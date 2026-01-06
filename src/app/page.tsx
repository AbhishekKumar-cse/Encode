'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Bean, Bot, Loader2, X, PlusCircle, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { analyzeIngredientsFromText } from '@/ai/flows/analyze-ingredients-from-text';
import {
  personalAllergyGuardian,
  type PersonalAllergyGuardianInput,
  type PersonalAllergyGuardianOutput,
} from '@/ai/flows/personal-allergy-guardian';
import { AnalysisDisplay } from '@/components/analysis-display';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function AllergyWarning({ analysis }: { analysis: PersonalAllergyGuardianOutput }) {
  if (analysis.overall_safety_verdict.safe_to_eat) {
    return null;
  }

  return (
    <Alert variant="destructive" className="mb-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Allergy Alert!</AlertTitle>
      <AlertDescription>
        {analysis.overall_safety_verdict.reason}
      </AlertDescription>
    </Alert>
  );
}

export default function Home() {
  const [input, setInput] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [allergyAnalysis, setAllergyAnalysis] = useState<PersonalAllergyGuardianOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  const [allergies, setAllergies] = useState<string[]>(['soy', 'tree nuts']);
  const [sensitivities, setSensitivities] = useState<string[]>(['MSG']);
  const [allergyInput, setAllergyInput] = useState('');
  const [sensitivityInput, setSensitivityInput] = useState('');

  const triggerAnalysis = useCallback(
    async (text: string, currentAllergies: string[], currentSensitivities: string[]) => {
      if (text.trim().length < 4) {
        setAnalysis(null);
        setAllergyAnalysis(null);
        return;
      }

      setLoading(true);
      setAnalysis(null);
      setAllergyAnalysis(null);

      try {
        const allergyGuardianInput: PersonalAllergyGuardianInput = {
          product_ingredients: text,
          user_allergies: currentAllergies,
          user_sensitivities: currentSensitivities,
          product_label_info: {},
        };

        const [analysisResult, allergyResult] = await Promise.all([
          analyzeIngredientsFromText({ ingredientList: text }),
          personalAllergyGuardian(allergyGuardianInput),
        ]);

        setAnalysis(analysisResult.analysis);
        setAllergyAnalysis(allergyResult);

      } catch (error) {
        console.error('Analysis failed:', error);
        toast({
          variant: 'destructive',
          title: 'Analysis Failed',
          description: 'Could not analyze the ingredients. Please try again later.',
        });
        setAnalysis(null);
        setAllergyAnalysis(null);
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
      triggerAnalysis(text, allergies, sensitivities);
    }, 1500);
  };
  
  const handleListChange = (setter: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setter(prev => prev.includes(item) ? prev : [...prev, item]);
  };
  
  const handleListRemove = (setter: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setter(prev => prev.filter(i => i !== item));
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
            Paste ingredients. Understand instantly. Your personal AI food co-pilot.
          </p>
        </header>

        <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="shadow-lg md:col-span-2">
              <CardHeader>
                <CardTitle className="text-xl font-semibold">
                  What's in your food?
                </CardTitle>
                <CardDescription>
                  Paste the full ingredient list from a product label below.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={input}
                  onChange={handleInputChange}
                  placeholder="e.g., 'Enriched Flour (Wheat Flour, Niacin, Reduced Iron, Thiamine Mononitrate, Riboflavin, Folic Acid), Sugar, Soybean and/or Palm Oil, ...'"
                  className="w-full h-48 text-base p-4 border-2 border-input focus-visible:ring-primary rounded-lg"
                  aria-label="Ingredient list input"
                />
              </CardContent>
            </Card>

            <Card className="shadow-lg md:col-span-2">
              <CardHeader>
                <CardTitle className="text-xl font-semibold">
                  Analysis
                </CardTitle>
                 <CardDescription>
                  Here's what our AI thinks you should know about these ingredients.
                </CardDescription>
              </CardHeader>
              <CardContent className="min-h-80 overflow-y-auto relative p-6">
                {loading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/80 backdrop-blur-sm rounded-lg z-10">
                    <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                    <p className="text-muted-foreground">Analyzing...</p>
                  </div>
                )}
                 {allergyAnalysis && <AllergyWarning analysis={allergyAnalysis} />}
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
          </div>
          
          <Card className="shadow-lg h-fit">
            <CardHeader>
              <CardTitle className="text-xl font-semibold">
                Personal Allergy Guardian
              </CardTitle>
              <CardDescription>
                Add your allergies and sensitivities to get personalized warnings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="text-sm font-medium" htmlFor="allergies">Allergies</label>
                <div className="flex gap-2 mt-2">
                  <Input 
                    id="allergies" 
                    value={allergyInput} 
                    onChange={e => setAllergyInput(e.target.value)} 
                    placeholder="e.g., peanuts"
                    onKeyDown={(e) => { if (e.key === 'Enter') { handleListChange(setAllergies, allergyInput); setAllergyInput(''); e.preventDefault(); } }}
                  />
                  <Button onClick={() => { handleListChange(setAllergies, allergyInput); setAllergyInput(''); }} disabled={!allergyInput.trim()}><PlusCircle/></Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {allergies.map(item => (
                    <Badge key={item} variant="secondary" className="pl-3 pr-1 py-1 text-sm">
                      {item}
                      <button onClick={() => handleListRemove(setAllergies, item)} className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="sensitivities">Sensitivities</label>
                <div className="flex gap-2 mt-2">
                  <Input 
                    id="sensitivities" 
                    value={sensitivityInput} 
                    onChange={e => setSensitivityInput(e.target.value)} 
                    placeholder="e.g., gluten"
                    onKeyDown={(e) => { if (e.key === 'Enter') { handleListChange(setSensitivities, sensitivityInput); setSensitivityInput(''); e.preventDefault(); } }}
                    />
                  <Button onClick={() => { handleListChange(setSensitivities, sensitivityInput); setSensitivityInput(''); }} disabled={!sensitivityInput.trim()}><PlusCircle/></Button>
                </div>
                 <div className="flex flex-wrap gap-2 mt-3">
                  {sensitivities.map(item => (
                    <Badge key={item} variant="secondary" className="pl-3 pr-1 py-1 text-sm">
                      {item}
                      <button onClick={() => handleListRemove(setSensitivities, item)} className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
