// Mirrors the Java records in com.sharkielts.**.dto. Dates are ISO strings.

export type Skill = 'READING' | 'LISTENING'
export type AttemptScope = 'FULL_TEST' | 'SECTION' | 'QUESTION_TYPE'
export type AttemptMode = 'EXAM' | 'PRACTICE'
export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'ABANDONED'
export type WrongReason = 'BLANK' | 'OVER_WORD_LIMIT' | 'INCORRECT'
export type AnswerFormat = 'SINGLE_CHOICE' | 'MULTI_CHOICE' | 'TEXT'
export type TestStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type QuestionType =
  | 'MULTIPLE_CHOICE'
  | 'SENTENCE_COMPLETION'
  | 'SUMMARY_COMPLETION'
  | 'NOTE_COMPLETION'
  | 'TABLE_COMPLETION'
  | 'FLOW_CHART_COMPLETION'
  | 'SHORT_ANSWER'
  | 'TRUE_FALSE_NOT_GIVEN'
  | 'YES_NO_NOT_GIVEN'
  | 'MATCHING_INFORMATION'
  | 'MATCHING_HEADINGS'
  | 'MATCHING_FEATURES'
  | 'MATCHING_SENTENCE_ENDINGS'
  | 'DIAGRAM_LABEL_COMPLETION'
  | 'MATCHING'
  | 'PLAN_MAP_DIAGRAM_LABELLING'
  | 'FORM_COMPLETION'

export type Page<T> = { items: T[]; page: number; size: number; totalItems: number; totalPages: number }

// ---- Accounts ----

export type User = { id: string; email: string; username: string; status: string }
export type LoginRequest = { identifier: string; password: string }
export type RegisterRequest = { email: string; username: string; password: string }
export type ProfileRequest = {
  fullName: string | null
  avatarUrl: string | null
  phone: string | null
  targetBand: number | null
}
export type Profile = ProfileRequest & { userId: string }

// ---- Choosing what to practise ----

export type TestSummary = { id: number; title: string; skill: Skill; publishedAt: string }
export type SectionSummary = {
  id: number
  testId: number
  testTitle: string
  skill: Skill
  part: number
  title: string | null
  questionCount: number
}
export type QuestionTypeSummary = { questionType: QuestionType; groupCount: number }

// ---- Attempts ----

export type Option = { key: string; text: string | null }
export type Paragraph = { label: string | null; text: string | null }
export type QuestionView = {
  id: number
  number: number
  prompt: string | null
  options: Option[]
  answer: string | null
}
export type GroupView = {
  id: number
  questionType: QuestionType
  answerFormat: AnswerFormat
  instructions: string | null
  firstNumber: number | null
  lastNumber: number | null
  optionReuse: boolean
  maxWords: number | null
  numberAllowed: boolean
  imageUrl: string | null
  template: string | null
  audioStart: number | null
  audioEnd: number | null
  options: Option[]
  questions: QuestionView[]
}
export type SectionView = {
  id: number
  testId: number
  testTitle: string
  order: number
  title: string | null
  audioUrl: string | null
  paragraphs: Paragraph[]
  groups: GroupView[]
}
export type Attempt = {
  id: number
  skill: Skill
  scope: AttemptScope
  mode: AttemptMode
  status: AttemptStatus
  testId: number | null
  testTitle: string | null
  sectionId: number | null
  questionType: QuestionType | null
  startedAt: string
  deadline: string | null
  serverTime: string
  submittedAt: string | null
  sections: SectionView[]
}
export type AttemptSummary = {
  id: number
  skill: Skill
  scope: AttemptScope
  mode: AttemptMode
  status: AttemptStatus
  testId: number | null
  testTitle: string | null
  sectionId: number | null
  sectionTitle: string | null
  questionType: QuestionType | null
  startedAt: string
  deadline: string | null
  submittedAt: string | null
  correct: number | null
  total: number
  percentage: number | null
  band: number | null
}
export type StartAttemptRequest =
  | { scope: 'FULL_TEST'; testId: number; mode: AttemptMode }
  | { scope: 'SECTION'; sectionId: number }
  | { scope: 'QUESTION_TYPE'; skill: Skill; questionType: QuestionType; groupCount: number }
export type Answer = { questionId: number; value: string | null }

export type Evidence = {
  quote: string | null
  paragraph: string | null
  audioStart: number | null
  audioEnd: number | null
}
export type QuestionResult = {
  questionId: number
  number: number
  questionType: QuestionType
  answer: string | null
  correct: boolean
  wrongReason: WrongReason | null
  acceptedAnswers: string[]
  explanation: string | null
  evidence: Evidence
  wrongOptionReason: string | null
}
export type Result = {
  attemptId: number
  skill: Skill
  scope: AttemptScope
  mode: AttemptMode
  testId: number | null
  testTitle: string | null
  submittedAt: string
  correct: number
  total: number
  percentage: number
  band: number | null
  bandNote: string | null
  transcripts: { sectionId: number; transcript: string }[]
  questions: QuestionResult[]
}

// ---- Vocabulary ----

export type Meaning = {
  definition: string
  meaningVi: string | null
  example: string | null
  synonyms: string[]
  antonyms: string[]
}
export type PartOfSpeech =
  | 'NOUN'
  | 'VERB'
  | 'ADJECTIVE'
  | 'ADVERB'
  | 'PRONOUN'
  | 'PREPOSITION'
  | 'CONJUNCTION'
  | 'DETERMINER'
  | 'INTERJECTION'
  | 'PHRASE'
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
export type ReviewState = 'NEW' | 'LEARNING' | 'REVIEW' | 'RELEARNING'
export type Rating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY'

export type WordRequest = {
  word: string
  partOfSpeech: PartOfSpeech
  ipa: string | null
  audioUrl: string | null
  cefrLevel: CefrLevel | null
  meanings: Meaning[]
}
export type Word = WordRequest & { id: number; createdAt: string; updatedAt: string }
export type DeckSummary = {
  id: number
  name: string
  description: string | null
  wordCount: number
  savedCount: number
}
/** myWordId is null if this student has not saved the word. Otherwise it is the id of a MyWord, not of the word. */
export type StudentWord = { word: Word; myWordId: number | null }
export type MyWord = {
  id: number
  word: Word
  deckId: number | null
  note: string | null
  context: string | null
  sectionId: number | null
  createdAt: string
  state: ReviewState
  dueAt: string
  lastReviewAt: string | null
  reviewCount: number
  lapseCount: number
}
export type SaveWordRequest = { wordId: number; note: string | null; context: string | null; sectionId: number | null }
export type LearnResult = { added: MyWord[]; remainingToday: number }
export type ReviewQueue = { totalDue: number; items: MyWord[] }
/** successRate is a percentage, or null without reviews in the last 30 days. */
export type VocabularyStatistics = {
  total: number
  dueNow: number
  byState: Record<ReviewState, number>
  reviewsToday: number
  successRate: number | null
}

// ---- Vocabulary admin ----

export type DeckStatus = 'DRAFT' | 'PUBLISHED'
export type DeckRequest = { name: string; description: string | null }
export type AdminDeck = DeckRequest & {
  id: number
  status: DeckStatus
  wordCount: number
  createdAt: string
  updatedAt: string
}
export type ImportResult = { created: number; updated: number; addedToDeck: number }

// ---- Admin ----

export type QuestionDto = {
  number: number
  prompt: string | null
  options: Option[]
  acceptedAnswers: string[]
  explanation: string | null
  evidenceQuote: string | null
  evidenceParagraph: string | null
  evidenceStart: number | null
  evidenceEnd: number | null
  wrongOptionReasons: Record<string, string>
  anyOrderSet: number | null
}
export type GroupDto = {
  questionType: QuestionType
  answerFormat: AnswerFormat
  instructions: string | null
  firstNumber: number | null
  lastNumber: number | null
  optionReuse: boolean
  maxWords: number | null
  numberAllowed: boolean
  imageUrl: string | null
  template: string | null
  audioStart: number | null
  audioEnd: number | null
  options: Option[]
  questions: QuestionDto[]
}
export type SectionDto = {
  title: string | null
  audioUrl: string | null
  transcript: string | null
  paragraphs: Paragraph[]
  groups: GroupDto[]
}
export type TestRequest = { title: string; skill: Skill; sections: SectionDto[] }
export type AdminTestSummary = {
  id: number
  title: string
  skill: Skill
  status: TestStatus
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}
export type AdminTest = AdminTestSummary & { sections: SectionDto[] }
