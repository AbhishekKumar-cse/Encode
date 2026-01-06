'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Bean, Bot, Loader2, X, PlusCircle, AlertCircle, Replace, UserCheck, HeartPulse } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { analyzeIngredientsFromText } from '@/ai/flows/analyze-ingredients-from-text';
import {
  personalAllergyGuardian,
  type PersonalAllergyGuardianInput,
  type PersonalAllergyGuardianOutput,
} from '@/ai/flows/personal-allergy-guardian';
import { suggestIngredientSubstitution, type SubstitutionInput, type SubstitutionOutput } from '@/ai/flows/substitution-copilot';
import { inferUserIntent, type InferUserIntentOutput } from '@/ai/flows/infer-user-intent';

import { AnalysisDisplay } from '@/components/analysis-display';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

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

function SubstitutionDialog({ open, setOpen, substitutionResult, loading, error }: { open: boolean, setOpen: (open: boolean) => void, substitutionResult: SubstitutionOutput | null, loading: boolean, error: string | null }) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ingredient Substitution Co-Pilot</DialogTitle>
          <DialogDescription>
            AI-powered suggestions for ingredient alternatives.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] overflow-y-auto p-1 pr-4">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          {error && (
             <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Substitution Failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {substitutionResult && (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-lg">Original Ingredient: {substitutionResult.original.name}</h3>
                <p className="text-sm text-muted-foreground">{substitutionResult.original.function}</p>
                <p className="mt-1">{substitutionResult.original.why_matters}</p>
              </div>
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Alternatives</h3>
                {substitutionResult.alternatives.map((alt, index) => (
                  <Card key={index}>
                    <CardHeader>
                      <CardTitle>{alt.name}</CardTitle>
                      <CardDescription>{alt.function}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <p><span className="font-semibold text-green-600">Better:</span> {alt.why_its_better}</p>
                      <p><span className="font-semibold text-orange-600">Worse:</span> {alt.why_its_worse}</p>
                      <p><span className="font-semibold text-gray-500">Uncertainty:</span> {alt.uncertainty}</p>
                      <p><span className="font-semibold">Confidence:</span> {Math.round(alt.confidence * 100)}%</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
               <div>
                <h3 className="font-semibold text-lg">Cross-Ingredient Analysis</h3>
                <p className="text-sm text-muted-foreground">{substitutionResult.cross_ingredient_analysis}</p>
              </div>
              <div>
                <h3 className="font-semibold text-lg">Best Match for You</h3>
                <p className="text-sm text-muted-foreground">{substitutionResult.best_match_for_user}</p>
              </div>
               <div>
                <h3 className="font-semibold text-lg">Next Questions</h3>
                <ul className="list-disc list-inside text-sm text-muted-foreground">
                  {substitutionResult.next_questions.map((q,i) => <li key={i}>{q}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}


export default function Home() {
  const [input, setInput] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [allergyAnalysis, setAllergyAnalysis] = useState<PersonalAllergyGuardianOutput | null>(null);
  const [healthProfile, setHealthProfile] = useState<InferUserIntentOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [healthProfileLoading, setHealthProfileLoading] = useState(false);
  const { toast } = useToast();
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const healthProfileDebounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const searchHistory = useRef<string[]>([]);

  const [allergies, setAllergies] = useState<string[]>(['soy', 'tree nuts']);
  const [sensitivities, setSensitivities] = useState<string[]>(['MSG']);
  const [allergyInput, setAllergyInput] = useState('');
  const [sensitivityInput, setSensitivityInput] = useState('');
  
  const [substitutionDialogOpen, setSubstitutionDialogOpen] = useState(false);
  const [substitutionResult, setSubstitutionResult] = useState<SubstitutionOutput | null>(null);
  const [substitutionLoading, setSubstitutionLoading] = useState(false);
  const [substitutionError, setSubstitutionError] = useState<string | null>(null);


  const triggerAnalysis = useCallback(
    async (text: string, currentAllergies: string[], currentSensitivities: string[]) => {
      if (text.trim().length < 4) {
        setAnalysis(null);
        setAllergyAnalysis(null);
        return;
      }
      
      if (!searchHistory.current.includes(text)) {
        searchHistory.current.push(text);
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
  
  const triggerHealthProfileAnalysis = useCallback(async () => {
      if (searchHistory.current.length === 0) {
        return;
      }
      setHealthProfileLoading(true);
      try {
        const result = await inferUserIntent({
          ingredientList: searchHistory.current.join(', '),
        });
        setHealthProfile(result);
      } catch (error) {
        console.error('Health profile inference failed:', error);
        toast({
          variant: 'destructive',
          title: 'Health Profile Failed',
          description: 'Could not infer your health profile at this time.',
        });
      } finally {
        setHealthProfileLoading(false);
      }
  }, [toast]);

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = event.target.value;
    setInput(text);

    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }
    if (healthProfileDebounceTimeout.current) {
        clearTimeout(healthProfileDebounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(() => {
      triggerAnalysis(text, allergies, sensitivities);
    }, 1500);

    healthProfileDebounceTimeout.current = setTimeout(() => {
        triggerHealthProfileAnalysis();
    }, 5000);
  };
  
  const handleListChange = (setter: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setter(prev => prev.includes(item) ? prev : [...prev, item]);
  };
  
  const handleListRemove = (setter: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setter(prev => prev.filter(i => i !== item));
  };

  const onFindSubstitute = async (ingredientName: string) => {
    setSubstitutionResult(null);
    setSubstitutionError(null);
    setSubstitutionLoading(true);
    setSubstitutionDialogOpen(true);
    try {
      const input: SubstitutionInput = {
        original_ingredient: ingredientName,
        reason_for_substitution: 'General query',
        product_type: 'food'
      };
      const result = await suggestIngredientSubstitution(input);
      setSubstitutionResult(result);
    } catch (e: any) {
      console.error("Substitution failed:", e);
      setSubstitutionError(e.message || "An unknown error occurred.");
    } finally {
      setSubstitutionLoading(false);
    }
  };


  useEffect(() => {
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
      if (healthProfileDebounceTimeout.current) {
        clearTimeout(healthProfileDebounceTimeout.current);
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
                {!loading && analysis && <AnalysisDisplay analysis={analysis} onFindSubstitute={onFindSubstitute} />}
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
            <Tabs defaultValue="allergies" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="allergies"><UserCheck className="w-4 h-4 mr-2"/>Allergy Guardian</TabsTrigger>
                <TabsTrigger value="profile"><HeartPulse className="w-4 h-4 mr-2"/>Health Profile</TabsTrigger>
              </TabsList>
              <TabsContent value="allergies">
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
              </TabsContent>
               <TabsContent value="profile">
                <CardHeader>
                  <CardTitle className="text-xl font-semibold">Inferred Health Profile</CardTitle>
                  <CardDescription>
                    Based on your searches, here's what the AI thinks you care about. This profile helps personalize your results.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {healthProfileLoading && (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  )}
                  {!healthProfileLoading && !healthProfile && (
                     <div className="flex flex-col items-center justify-center h-full text-center p-4 rounded-lg bg-muted/50">
                        <Bot className="h-10 w-10 text-muted-foreground mb-3" />
                        <p className="text-sm text-muted-foreground">Search for some ingredients to generate your health profile.</p>
                    </div>
                  )}
                  {healthProfile && (
                    <>
                    <div>
                      <h4 className="font-semibold mb-2">Inferred Dietary Preferences</h4>
                      <div className="flex flex-wrap gap-2">
                        {healthProfile.dietaryPreferences.map(p => <Badge key={p} variant="outline">{p}</Badge>)}
                        {healthProfile.dietaryPreferences.length === 0 && <p className="text-sm text-muted-foreground">No specific preferences inferred yet.</p>}
                      </div>
                    </div>
                     <div>
                      <h4 className="font-semibold mb-2">Inferred Health Concerns</h4>
                      <div className="flex flex-wrap gap-2">
                        {healthProfile.healthConcerns.map(p => <Badge key={p} variant="outline">{p}</Badge>)}
                         {healthProfile.healthConcerns.length === 0 && <p className="text-sm text-muted-foreground">No specific concerns inferred yet.</p>}
                      </div>
                    </div>
                    <Card className="bg-secondary/50">
                        <CardContent className="p-4">
                            <p className="text-sm font-medium">Reasoning</p>
                            <p className="text-sm text-secondary-foreground mt-1">{healthProfile.reasoning}</p>
                            <p className="text-sm font-semibold mt-3">Confidence: <span className="text-primary">{Math.round(healthProfile.confidence * 100)}%</span></p>
                        </CardContent>
                    </Card>
                    </>
                  )}
                </CardContent>
              </TabsContent>
            </Tabs>
          </Card>
        </main>
        
        <SubstitutionDialog 
          open={substitutionDialogOpen}
          setOpen={setSubstitutionDialogOpen}
          substitutionResult={substitutionResult}
          loading={substitutionLoading}
          error={substitutionError}
        />
      </div>
    </div>
  );
}
