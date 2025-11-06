export enum GenerationType {
  RPP_DRAFT = 'RPP Draf (Kerangka)',
  RPP = 'RPP (Rencana Pelaksanaan Pembelajaran)',
  MODULE = 'Modul Ajar Lengkap',
  MODULE_CONCISE = 'Modul Ajar (Singkat)',
  MATERIALS = 'Bahan Ajar',
  FLOWCHART = 'Alur Pembelajaran (Flowchart)',
  CONTINUOUS_FLOWCHART = 'Alur Pembelajaran Berkesinambungan (Continuous Flowchart)',
  DEEP_LEARNING_CURRICULUM = 'Kurikulum Pembelajaran Mendalam',
  MODEL = 'Saran Model Pembelajaran',
  LESSON_SUMMARY = 'Ringkasan Pembelajaran',
  SUMMATIVE_ASSESSMENT = 'Asesmen Sumatif',
  JOBSHEET = 'Jobsheet Praktik'
}

export interface CustomField {
  id: number;
  label: string;
  value: string;
  icon?: string;
  validationType?: 'none' | 'minLength' | 'maxLength' | 'regex';
  validationValue?: string;
  validationMessage?: string;
}

export interface FormData {
  subject: string;
  gradeLevel: string;
  topic: string;
  subTopic?: string;
  chapterTitle?: string;
  keyConcepts?: string;
  learningObjectives: string;
  essentialQuestions: string;
  learningTwist: string;
  authenticChallenge: string;
  diagnosticAssessment: string;
  formativeAssessment: string[];
  summativeAssessmentType: string;
  summativeAssessmentCriteria: string;
  duration: string;
  learningMedia: string[];
  materialPriority: number;
  generationType: GenerationType;
  curriculum: string;
  teachingApproach: string;
  teachingModel: string;
  teachingStrategies: string[];
  materialType: string;
  moduleDetails?: string;
  materialDetails?: string;
  rppDetails?: string;
  specialNeeds?: string;
  differentiationContent: string;
  differentiationProcess: string;
  differentiationProduct: string;
  customFields: CustomField[];
  quizQuestion: string;
  quizOptions: string[];
  quizCorrectAnswer: string;
  quizCorrectFeedback: string;
  quizIncorrectFeedback: string;
  implementationDate?: string;
  sessionNumber: number;

  // New fields for psychological principles
  cognitiveLoad: number;
  includeRetrieval: boolean;
  narrativeHook?: string;
  pancasilaProfile: string[];
}

export interface SavedPlan {
  id: number;
  formData: FormData;
  generatedContent: string;
  generatedIllustration?: string | null;
  createdAt: string; // ISO string date
}