


import React, { useState, useCallback, useRef, useEffect } from 'react';
import { GeneratorForm, defaultFormData } from './components/GeneratorForm';
import { ResultCard } from './components/ResultCard';
import { Header } from './components/Header';
import { LoadingSpinner } from './components/LoadingSpinner';
// FIX: Added generateIllustration to the import to resolve module export error.
import { generateEducationalContent, generateIllustration } from './services/geminiService';
import type { FormData, SavedPlan } from './types';
import { SearchResultsModal } from './components/SearchResultsModal';
import { Footer } from './components/Footer';
import { SparklesIcon } from './components/icons/SparklesIcon';
import { PlusIcon } from './components/icons/PlusIcon';
import { AlertIcon } from './components/icons/AlertIcon';

const App: React.FC = () => {
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [generatedContent, setGeneratedContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  
  const [generatedIllustration, setGeneratedIllustration] = useState<string | null>(null);
  const [isIllustrationLoading, setIsIllustrationLoading] = useState<boolean>(false);
  const [illustrationError, setIllustrationError] = useState<string | null>(null);

  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>([]);
  const [modalPlans, setModalPlans] = useState<SavedPlan[]>([]);
  const [isPlansModalOpen, setIsPlansModalOpen] = useState(false);
  const [activePlanId, setActivePlanId] = useState<number | null>(null);

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [planToDeleteId, setPlanToDeleteId] = useState<number | null>(null);

  useEffect(() => {
    try {
        const storedPlans = localStorage.getItem('savedPlans');
        if (storedPlans) {
            setSavedPlans(JSON.parse(storedPlans));
        }
    } catch (e) {
        console.error("Failed to load saved plans from localStorage", e);
        localStorage.removeItem('savedPlans');
    }
  }, []);
  
  const handleNewPlan = () => {
    if (window.confirm("Apakah Anda yakin ingin memulai rencana baru? Semua isian dan hasil saat ini akan dibersihkan.")) {
        setFormData(defaultFormData);
        setGeneratedContent('');
        setGeneratedIllustration(null);
        setError(null);
        setIllustrationError(null);
        setActivePlanId(null);
    }
  };

  const handleGenerate = useCallback(async (currentFormData: FormData) => {
    setIsLoading(true);
    setGeneratedContent('');
    setError(null);
    setGeneratedIllustration(null);
    setIsIllustrationLoading(false);
    setIllustrationError(null);

    try {
      const content = await generateEducationalContent(currentFormData);
      setGeneratedContent(content);

      // Auto-scroll to result on smaller screens
      if (window.innerWidth < 1280) { // xl breakpoint
        setTimeout(() => {
          contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
      }

      const newPlan: SavedPlan = {
        id: Date.now(),
        formData: currentFormData,
        generatedContent: content,
        generatedIllustration: null, // Illustration is generated separately now
        createdAt: new Date().toISOString(),
      };

      setActivePlanId(newPlan.id);

      setSavedPlans(prevPlans => {
          const updatedPlans = [...prevPlans, newPlan];
          try {
            localStorage.setItem('savedPlans', JSON.stringify(updatedPlans));
          } catch (e) {
            console.error("Failed to save plans to localStorage", e);
          }
          return updatedPlans;
      });

    } catch (err) {
      if (err instanceof Error) {
        setError(`${err.message}`);
      } else {
        setError('An unknown error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleGenerateIllustration = useCallback(async () => {
    if (!formData.topic) {
        setIllustrationError("Topik harus diisi untuk membuat ilustrasi.");
        return;
    }
    setIsIllustrationLoading(true);
    setIllustrationError(null);
    try {
        const illustrationUrl = await generateIllustration(formData.topic, formData.gradeLevel);
        setGeneratedIllustration(illustrationUrl);
        
        setSavedPlans(prevPlans => {
            if (!activePlanId) {
                console.warn("No active plan ID set. Illustration cannot be saved to a plan.");
                return prevPlans;
            }
    
            const planIndex = prevPlans.findIndex(p => p.id === activePlanId);
    
            if (planIndex !== -1) {
                const updatedPlans = [...prevPlans];
                updatedPlans[planIndex] = { ...updatedPlans[planIndex], generatedIllustration: illustrationUrl };
                
                try {
                    localStorage.setItem('savedPlans', JSON.stringify(updatedPlans));
                } catch (e) {
                    console.error("Failed to update plan with illustration in localStorage", e);
                }
                return updatedPlans;
            }
            
            console.warn(`Could not find plan with ID ${activePlanId} to save illustration.`);
            return prevPlans;
        });

    } catch (imgErr) {
        if (imgErr instanceof Error) {
            setIllustrationError(imgErr.message);
        } else {
            setIllustrationError('An unknown error occurred while generating the illustration.');
        }
    } finally {
        setIsIllustrationLoading(false);
    }
  }, [formData.topic, formData.gradeLevel, activePlanId]);
  
  const handleSearch = (query: string) => {
    if (!query.trim()) {
        setModalPlans([]);
        setIsPlansModalOpen(false);
        return;
    }

    const lowerCaseQuery = query.toLowerCase();
    const results = savedPlans.filter(plan =>
        plan.formData.topic.toLowerCase().includes(lowerCaseQuery) ||
        plan.formData.subject.toLowerCase().includes(lowerCaseQuery) ||
        plan.formData.gradeLevel.toLowerCase().includes(lowerCaseQuery) ||
        plan.generatedContent.toLowerCase().includes(lowerCaseQuery)
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // Sort by newest first

    setModalPlans(results);
    setIsPlansModalOpen(true);
  };
  
  const handleSelectPlan = (plan: SavedPlan) => {
    // Merge with defaults for backward compatibility with older saved plans
    setFormData({ ...defaultFormData, ...plan.formData });
    setGeneratedContent(plan.generatedContent);
    setGeneratedIllustration(plan.generatedIllustration || null);
    setActivePlanId(plan.id);
    setError(null);
    setIsIllustrationLoading(false);
    setIllustrationError(null);
    setIsPlansModalOpen(false);
  };

  const handleShowHistory = () => {
    const sortedPlans = [...savedPlans].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setModalPlans(sortedPlans);
    setIsPlansModalOpen(true);
  };

  const handleDeletePlan = (planId: number) => {
    setPlanToDeleteId(planId);
    setIsConfirmModalOpen(true);
  };

  const confirmDeletePlan = () => {
    if (planToDeleteId === null) return;

    const updatedPlans = savedPlans.filter(p => p.id !== planToDeleteId);
    setSavedPlans(updatedPlans);
    try {
        localStorage.setItem('savedPlans', JSON.stringify(updatedPlans));
    } catch (e) {
        console.error("Failed to update saved plans in localStorage", e);
    }
    // Also update the plans shown in the modal to reflect the deletion immediately
    setModalPlans(prev => prev.filter(p => p.id !== planToDeleteId));

    setIsConfirmModalOpen(false);
    setPlanToDeleteId(null);
  };

  return (
    <div className="min-h-screen font-sans text-slate-700 dark:text-slate-300 antialiased flex flex-col">
      <div className="no-print">
        <Header onSearch={handleSearch} onShowHistory={handleShowHistory} onNewPlan={handleNewPlan} />
      </div>
      <main className="container mx-auto p-4 md:p-8 flex-grow">
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-8 items-start">
          <div className="no-print xl:col-span-3">
            <GeneratorForm 
              formData={formData}
              onFormChange={setFormData}
              onSubmit={handleGenerate} 
              isLoading={isLoading} 
              generatedContent={generatedContent}
            />
          </div>
          <div className="xl:sticky top-28 h-full xl:col-span-2">
            {isLoading && <div className="no-print"><LoadingSpinner /></div>}
            {(generatedContent || error) && !isLoading && (
              <ResultCard 
                content={generatedContent} 
                error={error} 
                ref={contentRef} 
                formData={formData}
                generatedIllustration={generatedIllustration}
                isIllustrationLoading={isIllustrationLoading}
                illustrationError={illustrationError}
                onGenerateIllustration={handleGenerateIllustration}
              />
            )}
            {!isLoading && !generatedContent && !error && (
               <div className="bg-white/60 dark:bg-slate-800/60 p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700/50 backdrop-blur-lg transition-all duration-300 text-center flex flex-col items-center justify-center h-full no-print">
                  <div className="p-4 bg-primary-100 dark:bg-primary-900/40 rounded-full">
                      <SparklesIcon className="w-12 h-12 text-primary-500" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mt-6">Menunggu Instruksi Anda</h2>
                  <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
                    Isi formulir di sebelah kiri untuk memulai keajaiban. Konten yang dihasilkan AI akan muncul di sini.
                  </p>
               </div>
            )}
          </div>
        </div>
      </main>
       <SearchResultsModal 
        isOpen={isPlansModalOpen}
        onClose={() => setIsPlansModalOpen(false)}
        results={modalPlans}
        onSelect={handleSelectPlan}
        onDelete={handleDeletePlan}
      />
      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={confirmDeletePlan}
        title="Konfirmasi Penghapusan"
        message="Apakah Anda yakin ingin menghapus rencana ini? Tindakan ini tidak dapat diurungkan."
      />
      <Footer />
    </div>
  );
};

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-opacity duration-300"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmation-title"
    >
      <div
        className="bg-white dark:bg-slate-900 max-w-md w-full rounded-2xl shadow-2xl flex flex-col modal-content"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                <AlertIcon className="h-6 w-6 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
            <h3 id="confirmation-title" className="mt-4 text-lg font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
            <div className="mt-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">{message}</p>
            </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse rounded-b-2xl">
            <button
              type="button"
              className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 dark:focus:ring-offset-slate-900 sm:ml-3 sm:w-auto sm:text-sm transition-colors"
              onClick={onConfirm}
            >
              Hapus
            </button>
            <button
              type="button"
              className="mt-3 w-full inline-flex justify-center rounded-md border border-slate-300 dark:border-slate-600 shadow-sm px-4 py-2 bg-white dark:bg-slate-700 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-slate-900 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition-colors"
              onClick={onClose}
            >
              Batal
            </button>
        </div>
      </div>
    </div>
  );
};


export default App;