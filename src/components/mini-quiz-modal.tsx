import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { HankoStamp, MicroLabel, SumiButton } from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { recordQuizAttempt } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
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
  const { palette } = useSumiTheme();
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
    if (isCorrect) setCorrectCount((c) => c + 1);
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
            { backgroundColor: palette.paper, borderColor: palette.inkLine },
          ]}>
          <View style={styles.topRow}>
            <Text style={[styles.title, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
              小テスト · Latihan Cepat
            </Text>
            <Pressable onPress={resetAndClose}>
              <Text style={{ color: palette.inkFaint, fontSize: 18 }}>✕</Text>
            </Pressable>
          </View>

          {questions.length === 0 ? (
            <View style={styles.centerBox}>
              <Text style={{ color: palette.inkSoft, textAlign: 'center' }}>
                Kalimat ini terlalu singkat untuk dibuatkan soal kuis otomatis.
              </Text>
            </View>
          ) : finished ? (
            <View style={styles.centerBox}>
              <HankoStamp
                text={correctCount === questions.length ? '花丸' : '○'}
                tone={correctCount === questions.length ? 'matcha' : 'shu'}
              />
              <Text style={[styles.resultTitle, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
                Skor: {correctCount} / {questions.length}
              </Text>
              <SumiButton label="Selesai" tone="shu" onPress={resetAndClose} />
            </View>
          ) : currentQ ? (
            <ScrollView contentContainerStyle={styles.quizBody}>
              <MicroLabel>{`Soal ${currentIndex + 1} dari ${questions.length}`}</MicroLabel>
              <Text style={[styles.prompt, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
                {currentQ.promptId}
              </Text>
              <View
                style={[
                  styles.contextBox,
                  { backgroundColor: palette.paper2, borderColor: palette.inkLine },
                ]}>
                <Text style={[styles.contextText, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
                  {currentQ.japaneseContext}
                </Text>
              </View>

              <View style={styles.optionsList}>
                {currentQ.options.map((opt) => {
                  const isPicked = selectedOption === opt;
                  const isRight = opt === currentQ.correctAnswer;
                  let border = palette.inkLine;
                  let textColor = palette.ink;
                  let bg = palette.paper2;

                  if (selectedOption !== null) {
                    if (isRight) {
                      border = palette.matcha;
                      textColor = palette.matcha;
                    } else if (isPicked) {
                      border = palette.shu;
                      textColor = palette.shu;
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
                    { backgroundColor: palette.paper2, borderColor: palette.inkLine },
                  ]}>
                  <HankoStamp
                    text={selectedOption === currentQ.correctAnswer ? '○ Benar' : `× ${currentQ.correctAnswer}`}
                    tone={selectedOption === currentQ.correctAnswer ? 'matcha' : 'shu'}
                  />
                  <Text style={[styles.explText, { color: palette.inkSoft }]}>
                    {currentQ.explanationId}
                  </Text>
                  <SumiButton
                    label={currentIndex + 1 < questions.length ? 'Soal Berikutnya →' : 'Lihat Hasil →'}
                    tone="shu"
                    onPress={handleNext}
                  />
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
    borderTopWidth: 1,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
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
  title: { fontSize: 18 },
  quizBody: { gap: 12, paddingBottom: 24 },
  prompt: { fontSize: 15, lineHeight: 22 },
  contextBox: { borderWidth: 1, borderRadius: 2, padding: 14 },
  contextText: { fontSize: 16, lineHeight: 24 },
  optionsList: { gap: 8 },
  optionBtn: { borderWidth: 1.5, borderRadius: 2, padding: 13 },
  optionText: { fontSize: 15, fontWeight: '700' },
  explanationBox: { borderWidth: 1, borderRadius: 2, padding: 14, gap: 8 },
  explText: { fontSize: 13, lineHeight: 19 },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 14,
  },
  resultTitle: { fontSize: 22 },
});
