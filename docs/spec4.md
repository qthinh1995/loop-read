/speckit.specify Build the Timed Multiple-Choice Flashcard Game and AI Rewrite Helper for LoopRead.
- Flashcard Game: Pull a randomized batch of words/phrases from the user's Reminder List, prioritizing Levels 1–3. Display the English word/phrase with 4 multiple-choice meaning options in the user's native language (1 correct + 3 plausible distractors). Start a reaction timer as soon as the card appears and stop when the user selects an option.
- Automatic Level Recalibration:
  - Correct and fast (< 3 seconds): promote Remember Level by +1 (max 5).
  - Correct and slow (>= 3 seconds): keep current Remember Level.
  - Incorrect or timeout: demote Remember Level by -1 (min 1) and show the correct meaning plus one saved example sentence.
- AI Rewrite Helper: Provide a dual-input screen where users enter (1) their native-language phrase (e.g., "Ăn cơm chưa?") and (2) their English attempt (e.g., "Eating yet?"). The AI returns a brief explanation of what sounds unnatural or grammatically off, followed by categorized natural English alternatives (e.g., Casual, Friendly/Contextual). Every suggested phrase must have a one-tap button to save it to the Reminder List at Remember Level 1.