import { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, ArrowRight, BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/ui/Spinner';
import type { SubjectQuestion, Subject } from '@/lib/types';

interface SubjectTestProps {
  subject: Subject;
  userId: string;
  onPass: () => void;
  onSkip?: () => void;
}

const PASS_THRESHOLD = 0.7;
const QUESTIONS_PER_TEST = 5;

export function SubjectTest({ subject, userId, onPass, onSkip }: SubjectTestProps) {
  const { t, lang } = useLang();
  const [questions, setQuestions] = useState<SubjectQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    loadQuestions();
  }, [subject.id]);

  const loadQuestions = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('subject_questions')
      .select('*')
      .eq('subject_id', subject.id)
      .eq('is_active', true);

    if (data && data.length > 0) {
      // Shuffle and take QUESTIONS_PER_TEST
      const shuffled = [...data].sort(() => Math.random() - 0.5).slice(0, QUESTIONS_PER_TEST);
      setQuestions(shuffled as SubjectQuestion[]);
    }
    setLoading(false);
  };

  const handleAnswer = (questionId: string, answer: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const handleSubmit = () => {
    let correct = 0;
    questions.forEach((q) => {
      if (answers[q.id] === q.correct_answer) correct++;
    });
    const finalScore = Math.round((correct / questions.length) * 100);
    setScore(finalScore);
    setPassed(finalScore >= PASS_THRESHOLD * 100);
    setSubmitted(true);
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
    setScore(0);
    setPassed(false);
    loadQuestions();
  };

  const subjectName = lang === 'fr' && subject.name_fr ? subject.name_fr : subject.name;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size={32} />
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="card p-6 text-center">
        <BookOpen size={40} className="mx-auto text-navy-300" />
        <p className="mt-3 text-sm text-navy-500">
          {lang === 'en' ? 'No test questions available for this subject yet. You can continue.' : 'Aucune question de test pour cette matière. Vous pouvez continuer.'}
        </p>
        <button onClick={onPass} className="btn-primary mt-4">
          {t('continueToNext')} <ArrowRight size={16} />
        </button>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="card p-6 text-center">
        <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
          passed ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-red-100 dark:bg-red-900/30'
        }`}>
          {passed ? <CheckCircle2 size={32} className="text-emerald-500" /> : <XCircle size={32} className="text-red-500" />}
        </div>
        <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
          {passed ? t('testPassed') : t('testFailed')}
        </h3>
        <p className="mt-2 text-3xl font-bold text-navy-800 dark:text-white">
          {score}% <span className="text-sm font-normal text-navy-400">({t('yourScore')})</span>
        </p>
        <p className="mt-1 text-xs text-navy-400">
          {lang === 'en' ? `Passing score: 70%` : `Score de réussite : 70%`}
        </p>
        {passed ? (
          <button onClick={onPass} className="btn-primary mt-5">
            {t('continueToNext')} <ArrowRight size={16} />
          </button>
        ) : (
          <button onClick={handleRetake} className="btn-outline mt-5">
            {t('retakeTest')}
          </button>
        )}
      </div>
    );
  }

  const allAnswered = questions.every((q) => answers[q.id]);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex items-center gap-2">
          <BookOpen size={18} className="text-gold-500" />
          <h3 className="font-display text-sm font-bold text-navy-900 dark:text-white">
            {subjectName}
          </h3>
        </div>
        <p className="mt-1 text-xs text-navy-400">{t('testInstructions')}</p>
      </div>

      {questions.map((q, idx) => (
        <div key={q.id} className="card p-4">
          <p className="text-sm font-semibold text-navy-800 dark:text-navy-100">
            {t('question')} {idx + 1} {t('of')} {questions.length}
          </p>
          <p className="mt-1 text-sm text-navy-700 dark:text-navy-200">{q.question}</p>
          <div className="mt-3 space-y-2">
            {(['a', 'b', 'c', 'd'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(q.id, opt)}
                className={`flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left text-sm transition-all ${
                  answers[q.id] === opt
                    ? 'border-gold-400 bg-gold-50 dark:border-gold-400 dark:bg-gold-900/20'
                    : 'border-navy-200 hover:border-navy-300 dark:border-navy-700 dark:hover:border-navy-600'
                }`}
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  answers[q.id] === opt
                    ? 'bg-gold-400 text-white'
                    : 'bg-navy-100 text-navy-500 dark:bg-navy-800 dark:text-navy-400'
                }`}>
                  {opt.toUpperCase()}
                </span>
                <span className="text-navy-700 dark:text-navy-200">
                  {q[`option_${opt}`]}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}

      <button
        onClick={handleSubmit}
        disabled={!allAnswered}
        className="btn-primary w-full disabled:opacity-50"
      >
        {t('submitTest')}
      </button>
      {!allAnswered && (
        <p className="text-center text-xs text-navy-400">
          {lang === 'en' ? 'Answer all questions to submit' : 'Répondez à toutes les questions'}
        </p>
      )}
      {onSkip && (
        <button onClick={onSkip} className="block w-full text-center text-xs text-navy-400">
          {lang === 'en' ? 'Skip for now' : 'Passer pour l\'instant'}
        </button>
      )}
    </div>
  );
}
