'use client';

import { useMemo } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Info, ShieldAlert, FlaskConical, AlertTriangle, Replace } from 'lucide-react';

interface IngredientAnalysis {
  ingredient: string;
  sections: { title: string; content: string }[];
}

interface ParsedAnalysis {
  ingredients: IngredientAnalysis[];
  crossConcern: string | null;
  finalMessage: string | null;
}

function parseAnalysis(text: string): ParsedAnalysis {
  const ingredients: IngredientAnalysis[] = [];
  let crossConcern: string | null = null;
  let finalMessage: string | null = null;

  const sections = text
    .split(/(?=^[A-Z\s,.-]+$|^CROSS-INGREDIENT CONCERN:|^What else would help you decide\?)/m)
    .map(s => s.trim())
    .filter(Boolean);

  for (const section of sections) {
    if (section.startsWith('CROSS-INGREDIENT CONCERN:')) {
      crossConcern = section.replace('CROSS-INGREDIENT CONCERN:', '').trim();
    } else if (section.startsWith('What else would help you decide?')) {
      finalMessage = section;
    } else {
      const lines = section.split('\n');
      const ingredientName = lines[0];
      const content = lines.slice(1).join('\n');

      const subSectionsRaw = content
        .split(/(?=Why It Matters:|Tradeoffs:|Uncertainty:)/m)
        .map(s => s.trim())
        .filter(Boolean);

      const subSections = subSectionsRaw.map(subSection => {
        const [title, ...contentParts] = subSection.split(':');
        return {
          title: title.trim(),
          content: contentParts.join(':').trim(),
        };
      });

      if (ingredientName && subSections.length > 0) {
        ingredients.push({
          ingredient: ingredientName,
          sections: subSections,
        });
      }
    }
  }

  return { ingredients, crossConcern, finalMessage };
}

const getIconForTitle = (title: string) => {
  switch (title) {
    case 'Why It Matters':
      return <Info className="h-5 w-5 text-green-600 shrink-0" />;
    case 'Tradeoffs':
      return <ShieldAlert className="h-5 w-5 text-primary shrink-0" />;
    case 'Uncertainty':
      return <FlaskConical className="h-5 w-5 text-muted-foreground shrink-0" />;
    default:
      return <Info className="h-5 w-5 shrink-0" />;
  }
};

export function AnalysisDisplay({ analysis, onFindSubstitute }: { analysis: string, onFindSubstitute: (ingredientName: string) => void; }) {
  const parsedData = useMemo(() => parseAnalysis(analysis), [analysis]);

  if (!parsedData || parsedData.ingredients.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-muted-foreground">
                Could not parse the analysis. The format might be unexpected.
            </p>
        </div>
    );
  }

  const defaultActiveItems = parsedData.ingredients.map(ing => ing.ingredient);

  return (
    <div className="space-y-6">
      <Accordion type="multiple" defaultValue={defaultActiveItems} className="w-full">
        {parsedData.ingredients.map(item => (
          <AccordionItem value={item.ingredient} key={item.ingredient}>
            <AccordionTrigger className="text-lg font-semibold hover:no-underline pr-2">
              <div className="flex justify-between items-center w-full">
                <span>{item.ingredient}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
               <Button variant="outline" size="sm" onClick={() => onFindSubstitute(item.ingredient)} className="ml-auto flex items-center gap-2">
                <Replace className="h-4 w-4" />
                Find Substitute
              </Button>
              {item.sections.map(({ title, content }) => (
                <div key={title} className="flex flex-col">
                  <h4 className="flex items-center gap-2 font-semibold text-md mb-1">
                    {getIconForTitle(title)}
                    <span>{title}</span>
                  </h4>
                  <p className="text-muted-foreground pl-7">{content}</p>
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {parsedData.crossConcern && (
        <Card className="bg-secondary/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Cross-Ingredient Concern
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-foreground">{parsedData.crossConcern}</p>
          </CardContent>
        </Card>
      )}

      {parsedData.finalMessage && (
        <div className="p-4 bg-accent/20 border-l-4 border-green-500 text-green-800 dark:text-green-300 rounded-r-lg mt-6">
          <p className="font-medium">{parsedData.finalMessage}</p>
        </div>
      )}
    </div>
  );
}
