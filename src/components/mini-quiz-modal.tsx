import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { recordQuizAttempt } from '@/db/repositories';
import { generateContextualQuizzes } from '@/services/quiz-generator';
import { SentenceBreakdown } from '@/types/nihongo';

interface MiniQuizModalProps {
  visible: boolean;
  sentence: SentenceBreakdown | null;
  onClose: () => void;
  onQuizCompleted: () => void;
}

export function MiniQuizModal({
  visible,
  sentence,
  onClose,
  onQuizCompleted,
}: MiniQuizModalProps) {
  const isDark = useColorScheme() === 'dark';
  const questions = useMemo(
    () => (sentence ? generateContextualQuizzes(sentence) : []),
    [sentence]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const resetAndClose = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setFinished(false);
    onClose();
  };

  const currentQ = questions[currentIndex];

  const handleSelectOption = async (option: string) => {
    if (selectedOption !== null || !currentQ) return;
    setSelectedOption(option);
    const isCorrect = option === currentQ.correctAnswer;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
    }
    await recordQuizAttempt(currentQ.sentenceId, currentQ.type, isCorrect);
    onQuizCompleted();
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      setFinished(true);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={resetAndClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' },
          ]}>
          <View style={styles.topRow}>
            <Text style={[styles.title, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
              Latihan Cepat Kalimat
            </Text>
            <Pressable onPress={resetAndClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={isDark ? '#94A3B8' : '#475569'} />
            </Pressable>
          </View>

          {questions.length === 0 ? (
            <View style={styles.centerBox}>
              <Text style={[styles.emptyText, { color: isDark ? '#CBD5E1' : '#475569' }]}>
                Kalimat ini terlalu singkat untuk dibuatkan soal kuis otomatis. Coba kalimat lain ya!
              </Text>
            </View>
          ) : finished ? (
            <View style={styles.centerBox}>
              <Ionicons
                name="trophy"
                size={48}
                color={correctCount === questions.length ? '#16A34A' : '#2563EB'}
              />
              <Text style={[styles.resultTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                Skor: {correctCount} / {questions.length}
              </Text>
              <Text style={[styles.resultSub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                Hasil latihan sudah tercatat di statistik belajarmu.
              </Text>
              <Pressable onPress={resetAndClose} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Selesai</Text>
              </Pressable>
            </View>
          ) : currentQ ? (
            <ScrollView contentContainerStyle={styles.quizBody}>
              <Text style={[styles.progress, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                Soal {currentIndex + 1} dari {questions.length}
              </Text>
              <Text style={[styles.prompt, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                {currentQ.promptId}
              </Text>
              <View
                style={[
                  styles.contextBox,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                    borderColor: isDark ? '#334155' : '#CBD5E1',
                  },
                ]}>
                <Text style={[styles.contextText, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                  {currentQ.japaneseContext}
                </Text>
              </View>

              <View style={styles.optionsList}>
                {currentQ.options.map((opt) => {
                  const isPicked = selectedOption === opt;
                  const isRight = opt === currentQ.correctAnswer;
                  let bg = isDark ? '#1E293B' : '#F8FAFC';
                  let border = isDark ? '#334155' : '#CBD5E1';
                  let textColor = isDark ? '#F8FAFC' : '#0F172A';

                  if (selectedOption !== null) {
                    if (isRight) {
                      bg = isDark ? '#14532D' : '#DCFCE7';
                      border = '#22C55E';
                      textColor = isDark ? '#86EFAC' : '#15803D';
                    } else if (isPicked) {
                      bg = isDark ? '#7F1D1D' : '#FEE2E2';
                      border = '#EF4444';
                      textColor = isDark ? '#FCA5A5' : '#B91C1C';
                    }
                  }

                  return (
                    <Pressable
                      key={opt}
                      onPress={() => handleSelectOption(opt)}
                      style={[styles.optionBtn, { backgroundColor: bg, borderColor: border }]}>
                      <Text style={[styles.optionText, { color: textColor }]}>{opt}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {selectedOption !== null ? (
                <View
                  style={[
                    styles.explanationBox,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#EFF6FF',
                      borderColor: isDark ? '#3B82F6' : '#BFDBFE',
                    },
                  ]}>
                  <Text style={[styles.explTitle, { color: isDark ? '#93C5FD' : '#1D4ED8' }]}>
                    {selectedOption === currentQ.correctAnswer ? 'Benar!' : `Jawaban tepat: ${currentQ.correctAnswer}`}
                  </Text>
                  <Text style={[styles.explText, { color: isDark ? '#E2E8F0' : '#1E293B' }]}>
                    {currentQ.explanationId}
                  </Text>
                  <Pressable onPress={handleNext} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>
                      {currentIndex + 1 < questions.length ? 'Soal Berikutnya' : 'Lihat Hasil'}
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
    minHeight: 360,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  quizBody: {
    gap: 14,
    paddingBottom: 24,
  },
  progress: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  prompt: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  contextBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  contextText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  optionsList: {
    gap: 10,
  },
  optionBtn: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 14,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '700',
  },
  explanationBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  explTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  explText: {
    fontSize: 13,
    lineHeight: 19,
  },
  primaryBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  resultTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  resultSub: {
    fontSize: 14,
    textAlign: 'center',
  },
});
