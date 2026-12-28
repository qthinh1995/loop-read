# Full Product Specification: AI-Powered Personalized English Learning App

## 1. Product Overview

A Progressive Web App (PWA) designed around a **closed, self-improving learning loop**. Instead of static, one-size-fits-all lessons, the app dynamically generates daily reading passages, contextualized dictionary examples, natural phrasing corrections, and timed active-recall drills strictly tailored to the user’s **native language**, **target CEFR level**, **personal interests**, and **vocabulary mastery levels**.

**Platform Strategy:** Launched as an installable **PWA (Progressive Web App)** for instant cross-device access (desktop and mobile browsers), offline-friendly caching for saved words/readings, and seamless progression toward native iOS/Android wrapper or standalone apps in a later phase.

---

## 2. Core Features & Detailed Functionality

### 2.1 User Onboarding & Learning Profile

* **Authentication:** Email/password signup and sign-in, plus optional OAuth (Google/Apple).
* **Profile Configuration:**
* **Target CEFR Level:** `A1`, `A2`, `B1`, `B2`, `C1`, or `C2`. Governs grammar complexity, vocabulary density, and sentence structure across all AI-generated content.
* **Native Language:** Base language for translations, grammar notes, and AI Rewrite Helper inputs (e.g., Vietnamese).
* **Interesting Topics:** Multi-select tags (e.g., *Software Engineering, Travel, Food, Finance, Movies, Gaming*) used to theme every daily reading passage so practice feels engaging and relevant.



### 2.2 AI Settings, BYOK & Free Quota Fallback

* **Bring Your Own Key (BYOK) — Encrypted Server-Side:**
* Users can add, update, or remove their personal **Google AI Studio (Gemini) API Key** in their profile settings.
* Keys are **encrypted at rest** on the backend database so users stay connected seamlessly across devices and browsers—and so the backend can run automated background jobs (such as pre-generating the daily reading passage).
* **Key Validation:** Upon saving, the backend runs a lightweight ping to verify the key and displays a status badge (*Active*, *Invalid Key*, or *Quota Exceeded*).


* **Limited Free Quota Fallback:**
* New users without a personal API key (or users whose personal key hits a rate limit) automatically fall back to the app’s **managed free quota** powered by the platform’s master key.
* Clear usage indicator in Settings (e.g., *"3/5 daily free AI actions used — add your Gemini API key for unlimited generation"*).



### 2.3 Smart Dictionary

* **Instant Lookup:** Search single words, idioms, collocations, or phrasal verbs.
* **Localized Breakdown:** Displays definition, part of speech, IPA pronunciation, audio playback, and direct translation in the user's native language.
* **CEFR-Matched Examples:** Generates 2–3 natural example sentences calibrated to the user’s target CEFR level.
* **One-Tap Save:** Adds any entry directly to the **Reminder List** starting at Remember Level `1`.

### 2.4 Reminder List (Personalized Vocabulary Bank)

* **Unified Word Bank:** Searchable, filterable list of all saved words and phrases (filter by Remember Level, date added, or topic).
* **Mastery Scale (Remember Level 1–5):**
* **Level 1 (New / Forgotten):** Highest priority for Daily Readings and Flashcards.
* **Level 2 (Struggling):** High priority; needs frequent contextual exposure.
* **Level 3 (Familiar):** Moderate recall; appears occasionally to reinforce.
* **Level 4 (Strong):** Fast recognition; low frequency in readings.
* **Level 5 (Mastered):** Effortless recall; archived from regular rotation unless manually reset.


* **Example History Log:** Tapping any saved word opens all its example sentences—including new sentences automatically harvested from past Daily Reading passages.
* **Manual Controls:** Users can manually adjust the Remember Level or delete entries at any time.

### 2.5 Daily Reading Generator & Audio Sync

* **Adaptive AI Passage Generation:** Generates a personalized short story, article, or dialogue once a day (via background job or on-demand trigger) by:
1. Selecting target words/phrases from the user's **Reminder List**, heavily weighted toward **Levels 1 and 2**.
2. Weaving them naturally into a passage themed around one of the user's **Interesting Topics**.
3. Calibrating reading difficulty to the user's **CEFR level**.


* **AI Voice (TTS) Integration:**
* Uses **Gemini audio output / dedicated natural TTS API** (e.g., Gemini native audio or a managed paid TTS provider) for human-like pronunciation, natural intonation, and clear pacing.
* Controls include play/pause, rewind 5s, playback speed (`0.75x`, `1x`, `1.25x`), and sentence/word highlighting synced to audio.


* **Interactive Reading Lookup:** Users can tap or highlight any word or phrase inside the passage to open a floating lookup card with its native translation, CEFR example, and a button to add it to their Reminder List.
* **Automatic Example Enrichment:** After generating the passage, the system automatically extracts the sentence containing each target word from the text and **appends it as a new example** inside that word's Reminder List entry.

### 2.6 Timed Multiple-Choice Flashcard Game

* **Session Generation:** Pulls a randomized batch of words/phrases from the Reminder List (prioritizing Levels 1–3).
* **Active Recall with Verification:**
* Shows the target English word/phrase alongside **multiple-choice meaning options** in the user’s native language (1 correct answer + 3 plausible distractors).
* A reaction timer starts the instant the card loads and stops as soon as the user selects an answer.


* **Automated Remember Level Recalibration:**
* **Correct & Fast** (e.g., `< 3 seconds`): Upgrades Remember Level (`+1`, max `5`).
* **Correct & Slow** (e.g., `≥ 3 seconds`): Holds current level (or marks for another quick review).
* **Incorrect / Timeout:** Demotes Remember Level (`-1`, min `1`) and immediately displays the correct meaning plus one saved example sentence from the user's history.



### 2.7 AI Rewrite Helper (Native-to-Natural Translator)

* **Dual Input Interface:**
* *Input 1 (Native Phrase):* e.g., `"Ăn cơm chưa?"`
* *Input 2 (User's English Attempt):* e.g., `"Eating yet?"`


* **Structured Feedback Output:**
* **Why it needs adjustment:** Short, clear explanation of grammar, literal-translation habits, or tone mismatch.
* **Natural Alternatives:** Categorized suggestions matched to context:
* *Casual / Everyday:* `"Have you eaten yet?"` / `"Grabbed anything to eat?"`
* *Friendly / Contextual:* `"Have you had lunch yet?"` / `"Have you had dinner?"`




* **One-Tap Capture:** Any suggested natural phrase can be saved directly to the Reminder List at Level `1` so it enters the Daily Reading and Flashcard rotation.

---

## 3. Core Architecture & User Flow

### Closed Learning Loop

1. **Capture:** User looks up a word in the **Smart Dictionary** or checks a thought in the **AI Rewrite Helper** → saves the phrase to their **Reminder List** (Level `1`).
2. **Contextualize:** Next day, the **Daily Reading Generator** drops that exact phrase into an audio-narrated story tailored to their **CEFR level & interests** → automatically saves the new sentence into the phrase's example history.
3. **Verify & Reinforce:** User plays the **Timed Multiple-Choice Flashcard Game** → reaction speed + accuracy automatically promote or demote the phrase's Remember Level (`1–5`).

### Security & Cost Guardrails

* **Encryption:** User Gemini API keys are encrypted server-side (e.g., AES-256-GCM) with decryption occurring strictly in memory during outbound API calls; keys are never logged or returned in plaintext to the frontend after saving.
* **Audio Caching:** Generated TTS audio files for Daily Readings are cached in object storage per reading ID so replaying or switching playback speed never triggers duplicate TTS billing.
* **Rate Limiting:** The platform’s free quota is tracked per user per day/month on the backend to protect master API key costs.

---

## 4. Suggested MVP Rollout Phases

* **Phase 1 (Core Web PWA):** Auth, CEFR/Native Language/Topics onboarding, encrypted BYOK + free quota fallback, Smart Dictionary, Reminder List (Levels 1–5), and AI Rewrite Helper.
* **Phase 2 (Learning Loop Automation):** Daily Reading Generator with automatic example-sentence appending, interactive tap-to-lookup inside passages, and cached AI Voice (TTS) playback.
* **Phase 3 (Gamification & Expansion):** Timed multiple-choice Flashcard Game with automated level recalibration, offline PWA caching for saved readings/cards, and mobile app packaging.