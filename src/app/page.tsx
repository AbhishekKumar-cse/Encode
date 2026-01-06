'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Bean, Bot, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { analyzeIngredientsFromText } from '@/ai/flows/analyze-ingredients-from-text';
import { AnalysisDisplay } from '@/components/analysis-display';

export default function Home() {
  const [input, setInput] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  const triggerAnalysis = useCallback(
    async (text: string) => {
      if (text.trim().length < 4) {
        setAnalysis(null);
        return;
      }

      setLoading(true);
      setAnalysis(null);
      try {
        const result = await analyzeIngredientsFromText({ ingredientList: text });
        setAnalysis(result.analysis);
      } catch (error) {
        console.error('Analysis failed:', error);
        toast({
          variant: 'destructive',
          title: 'Analysis Failed',
          description: 'Could not analyze the ingredients. Please try again later.',
        });
        setAnalysis(null);
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = event.target.value;
    setInput(text);

    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(() => {
      triggerAnalysis(text);
    }, 1500); // Debounce time of 1.5 seconds
  };

  useEffect(() => {
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground font-body">
      <div className="container mx-auto p-4 sm:p-6 md:p-8">
        <header className="max-w-4xl mx-auto mb-8 text-center">
          <div className="inline-flex items-center gap-2 mb-2">
            <Bean className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold font-headline text-foreground">
              NutriAI
            </h1>
          </div>
          <p className="text-muted-foreground">
            Paste ingredients. Understand instantly.
          </p>
        </header>

        <main className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl font-semibold">
                What's in your food?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={input}
                onChange={handleInputChange}
                placeholder="Paste ingredient list here... e.g., 'Sodium Benzoate, Citric Acid'"
                className="w-full h-80 text-base p-4 border-2 border-input focus-visible:ring-primary rounded-lg"
                aria-label="Ingredient list input"
              />
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl font-semibold">
                What you need to know
              </CardTitle>
            </CardHeader>
            <CardContent className="h-80 overflow-y-auto relative p-6">
              {loading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/80 backdrop-blur-sm rounded-lg z-10">
                  <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                  <p className="text-muted-foreground">Analyzing...</p>
                </div>
              )}
              {!loading && analysis && <AnalysisDisplay analysis={analysis} />}
              {!loading && !analysis && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <Bot className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    Start typing to see AI-powered insights.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
