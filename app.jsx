const { useState, useEffect, useMemo, useCallback, useRef } = React;

/* ─── Utility Helpers ─── */
const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

const normalize = (s) => (s || "").trim().toLowerCase().replace(/[^a-z0-9\s]/g, "");

/* ─── Icons (inline SVG) ─── */
const IconCheck = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
);
const IconX = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);
const IconArrow = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
    </svg>
);
const IconBrain = () => (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.611L5 14.5" />
    </svg>
);

/* ─── MAIN APP ─── */
function App() {
    const masterData = useMemo(() => window.EXAM_DATA || [], []);

    // App state
    const [screen, setScreen] = useState("DASHBOARD"); // DASHBOARD | EXAM | REVIEW
    const [examMode, setExamMode] = useState("MCQ");
    const [difficulty, setDifficulty] = useState("NORMAL");
    const [selectedTopics, setSelectedTopics] = useState([]);

    // Exam state
    const [examItems, setExamItems] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [userAnswers, setUserAnswers] = useState([]);
    const [showFeedback, setShowFeedback] = useState(null); // null | 'correct' | 'wrong'
    const [feedbackAnswer, setFeedbackAnswer] = useState("");

    // Derived data
    const topics = useMemo(() => {
        const set = new Set();
        masterData.forEach((d) => set.add(d.topic));
        return Array.from(set);
    }, [masterData]);

    const topicCounts = useMemo(() => {
        const map = {};
        masterData.forEach((d) => {
            map[d.topic] = (map[d.topic] || 0) + 1;
        });
        return map;
    }, [masterData]);

    const examTypeCounts = useMemo(() => {
        let filtered = masterData;
        if (selectedTopics.length > 0) {
            filtered = masterData.filter((d) => selectedTopics.includes(d.topic));
        }
        const map = { MCQ: 0, MATCH: 0, MTF: 0, IDENT: 0, MIXED: 0 };
        filtered.forEach((d) => {
            if (map[d.recommendedExamType] !== undefined) map[d.recommendedExamType]++;
        });
        map.MIXED = filtered.length;
        return map;
    }, [masterData, selectedTopics]);

    // Topic toggle
    const toggleTopic = (t) => {
        setSelectedTopics((prev) =>
            prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
        );
    };

    const selectAllTopics = () => setSelectedTopics([...topics]);
    const clearAllTopics = () => setSelectedTopics([]);

    // Start exam
    const startExam = () => {
        let pool = masterData;
        if (selectedTopics.length > 0) {
            pool = masterData.filter((d) => selectedTopics.includes(d.topic));
        }
        if (examMode !== "MIXED") {
            pool = pool.filter((d) => d.recommendedExamType === examMode);
        }
        if (pool.length === 0) return;
        const shuffled = shuffle(pool);
        setExamItems(shuffled);
        setCurrentIndex(0);
        setScore(0);
        setUserAnswers([]);
        setShowFeedback(null);
        setFeedbackAnswer("");
        setScreen("EXAM");
    };

    // Submit answer handler
    const submitAnswer = (answer, isCorrect) => {
        const item = examItems[currentIndex];
        const correctAnswer = item.rawComponents.targetAnswer;
        setUserAnswers((prev) => [
            ...prev,
            {
                item,
                userAnswer: answer,
                correctAnswer,
                isCorrect,
                difficulty,
            },
        ]);
        if (isCorrect) {
            setScore((s) => s + 1);
            setShowFeedback("correct");
        } else {
            setShowFeedback("wrong");
        }
        setFeedbackAnswer(correctAnswer);
    };

    // Next question
    const nextQuestion = () => {
        setShowFeedback(null);
        setFeedbackAnswer("");
        if (currentIndex + 1 >= examItems.length) {
            setScreen("REVIEW");
        } else {
            setCurrentIndex((i) => i + 1);
        }
    };

    // Reset to dashboard
    const backToDashboard = () => {
        setScreen("DASHBOARD");
        setExamItems([]);
        setCurrentIndex(0);
        setScore(0);
        setUserAnswers([]);
        setShowFeedback(null);
    };

    // Render
    if (screen === "DASHBOARD") {
        return (
            <Dashboard
                topics={topics}
                topicCounts={topicCounts}
                selectedTopics={selectedTopics}
                toggleTopic={toggleTopic}
                selectAllTopics={selectAllTopics}
                clearAllTopics={clearAllTopics}
                examMode={examMode}
                setExamMode={setExamMode}
                difficulty={difficulty}
                setDifficulty={setDifficulty}
                examTypeCounts={examTypeCounts}
                startExam={startExam}
                totalItems={masterData.length}
            />
        );
    }

    if (screen === "EXAM") {
        return (
            <ExamScreen
                item={examItems[currentIndex]}
                index={currentIndex}
                total={examItems.length}
                score={score}
                difficulty={difficulty}
                setDifficulty={setDifficulty}
                examMode={examMode}
                showFeedback={showFeedback}
                feedbackAnswer={feedbackAnswer}
                submitAnswer={submitAnswer}
                nextQuestion={nextQuestion}
                backToDashboard={backToDashboard}
                allItems={examItems}
            />
        );
    }

    if (screen === "REVIEW") {
        return (
            <ReviewScreen
                userAnswers={userAnswers}
                score={score}
                total={examItems.length}
                backToDashboard={backToDashboard}
            />
        );
    }
}

/* ═══════════════════════════════════════════
   DASHBOARD SCREEN
   ═══════════════════════════════════════════ */
function Dashboard({
    topics, topicCounts, selectedTopics, toggleTopic,
    selectAllTopics, clearAllTopics,
    examMode, setExamMode, difficulty, setDifficulty,
    examTypeCounts, startExam, totalItems
}) {
    const modes = [
        { key: "MCQ", label: "Multiple Choice", icon: "🅰️", desc: "4-option standard questions" },
        { key: "MATCH", label: "Matching Type", icon: "🔗", desc: "Link premises to responses" },
        { key: "MTF", label: "Modified T/F", icon: "✅", desc: "True or False with corrections" },
        { key: "IDENT", label: "Identification", icon: "✏️", desc: "Type the correct answer" },
        { key: "MIXED", label: "All / Mixed", icon: "🔀", desc: "Shuffle through all types" },
    ];

    const activeCount = examTypeCounts[examMode] || 0;

    return (
        <div className="min-h-screen bg-surface-950 relative overflow-hidden">
            {/* Background decoration */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-brand-500/5 rounded-full blur-3xl" />
                <div className="absolute bottom-0 right-0 w-[500px] h-[400px] bg-brand-700/5 rounded-full blur-3xl" />
            </div>

            <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
                {/* Header */}
                <header className="text-center mb-10 animate-fade-in">
                    <div className="flex items-center justify-center gap-3 mb-3">
                        <span className="text-4xl">🌍</span>
                        <h1 className="text-3xl sm:text-4xl font-black gradient-text tracking-tight">
                            GeoMorph Mastery
                        </h1>
                    </div>
                    <p className="text-surface-400 text-sm sm:text-base max-w-xl mx-auto">
                        Total PDF Coverage — <span className="text-brand-400 font-semibold">{totalItems} facts</span> across{" "}
                        <span className="text-brand-400 font-semibold">{topics.length} topics</span>. Achieve 1:1 mastery.
                    </p>
                </header>

                {/* Topic Selector */}
                <section className="glass rounded-2xl p-5 sm:p-6 mb-6 animate-fade-in" id="topic-selector">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-surface-100 flex items-center gap-2">
                            📚 Topic Selector
                        </h2>
                        <div className="flex gap-2">
                            <button
                                onClick={selectAllTopics}
                                className="px-3 py-1.5 text-xs font-semibold bg-brand-600/20 text-brand-300 rounded-lg hover:bg-brand-600/30 transition-colors"
                            >
                                Select All
                            </button>
                            <button
                                onClick={clearAllTopics}
                                className="px-3 py-1.5 text-xs font-semibold bg-surface-700/50 text-surface-300 rounded-lg hover:bg-surface-700/80 transition-colors"
                            >
                                Clear
                            </button>
                        </div>
                    </div>
                    <p className="text-surface-400 text-xs mb-4">
                        Select topics to filter. Leave empty to include all topics.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {topics.map((t) => {
                            const isSelected = selectedTopics.includes(t);
                            return (
                                <button
                                    key={t}
                                    id={`topic-${t.replace(/\s/g, "-")}`}
                                    onClick={() => toggleTopic(t)}
                                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-medium transition-all duration-200 ${
                                        isSelected
                                            ? "bg-brand-600/20 border border-brand-500/40 text-brand-200 shadow-lg shadow-brand-500/10"
                                            : "bg-surface-800/50 border border-surface-700/50 text-surface-300 hover:bg-surface-700/60 hover:border-surface-600"
                                    }`}
                                >
                                    <span className="truncate mr-2">{t}</span>
                                    <span className={`text-xs font-mono px-2 py-0.5 rounded-full ${
                                        isSelected ? "bg-brand-500/30 text-brand-200" : "bg-surface-700 text-surface-400"
                                    }`}>
                                        {topicCounts[t]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Exam Type Selector */}
                <section className="glass rounded-2xl p-5 sm:p-6 mb-6 animate-fade-in" id="exam-type-selector">
                    <h2 className="text-lg font-bold text-surface-100 mb-4 flex items-center gap-2">
                        🎯 Examination Type
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        {modes.map((m) => {
                            const isActive = examMode === m.key;
                            return (
                                <button
                                    key={m.key}
                                    id={`mode-${m.key}`}
                                    onClick={() => setExamMode(m.key)}
                                    className={`relative p-4 rounded-xl text-left transition-all duration-200 ${
                                        isActive
                                            ? "bg-gradient-to-br from-brand-600/30 to-brand-800/20 border-2 border-brand-500 shadow-lg shadow-brand-500/20"
                                            : "bg-surface-800/50 border border-surface-700/50 hover:bg-surface-700/60 hover:border-surface-500/30"
                                    }`}
                                >
                                    <div className="text-2xl mb-2">{m.icon}</div>
                                    <div className="font-bold text-sm text-surface-100">{m.label}</div>
                                    <div className="text-xs text-surface-400 mt-1">{m.desc}</div>
                                    <div className={`mt-2 text-xs font-mono ${isActive ? "text-brand-300" : "text-surface-500"}`}>
                                        {examTypeCounts[m.key]} items
                                    </div>
                                    {isActive && (
                                        <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-brand-400 shadow-lg shadow-brand-400/50" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Difficulty Toggle */}
                <section className="glass rounded-2xl p-5 sm:p-6 mb-8 animate-fade-in" id="difficulty-toggle">
                    <h2 className="text-lg font-bold text-surface-100 mb-4 flex items-center gap-2">
                        <IconBrain /> Difficulty Engine
                    </h2>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                        <DifficultyToggle difficulty={difficulty} setDifficulty={setDifficulty} />
                        <div className="flex-1">
                            {difficulty === "NORMAL" ? (
                                <div className="animate-fade-in">
                                    <div className="text-sm font-bold text-emerald-400 mb-1">📖 Normal Mode</div>
                                    <p className="text-xs text-surface-400">
                                        Tests 1:1 rote memorization of the PDF. Questions are phrased exactly as written in the source material.
                                    </p>
                                </div>
                            ) : (
                                <div className="animate-fade-in">
                                    <div className="text-sm font-bold text-amber-400 mb-1">🧠 Situational Mode</div>
                                    <p className="text-xs text-surface-400">
                                        Tests real-world application and synthesis. Questions are rephrased as scenarios pointing to the same answer.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Launch Button */}
                <div className="text-center animate-fade-in">
                    <button
                        id="start-exam"
                        onClick={startExam}
                        disabled={activeCount === 0}
                        className={`px-10 py-4 rounded-2xl font-bold text-lg transition-all duration-300 ${
                            activeCount > 0
                                ? "bg-gradient-to-r from-brand-500 to-brand-700 text-white shadow-xl shadow-brand-500/30 hover:shadow-brand-500/50 hover:scale-105 active:scale-95"
                                : "bg-surface-700 text-surface-500 cursor-not-allowed"
                        }`}
                    >
                        {activeCount > 0 ? `🚀 Launch Exam — ${activeCount} Questions` : "No Questions Available"}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ─── Difficulty Toggle Component ─── */
function DifficultyToggle({ difficulty, setDifficulty }) {
    const isNormal = difficulty === "NORMAL";
    return (
        <button
            id="difficulty-switch"
            onClick={() => setDifficulty(isNormal ? "SITUATIONAL" : "NORMAL")}
            className={`relative w-24 h-12 rounded-full transition-all duration-300 flex-shrink-0 ${
                isNormal
                    ? "bg-emerald-600/30 border-2 border-emerald-500/60"
                    : "bg-amber-600/30 border-2 border-amber-500/60 toggle-glow"
            }`}
        >
            <div
                className={`absolute top-1 w-9 h-9 rounded-full transition-all duration-300 flex items-center justify-center text-lg shadow-lg ${
                    isNormal
                        ? "left-1 bg-emerald-500"
                        : "left-[calc(100%-2.5rem-0.25rem)] bg-amber-500"
                }`}
            >
                {isNormal ? "📖" : "🧠"}
            </div>
        </button>
    );
}

/* ═══════════════════════════════════════════
   EXAM SCREEN
   ═══════════════════════════════════════════ */
function ExamScreen({
    item, index, total, score, difficulty, setDifficulty,
    examMode, showFeedback, feedbackAnswer, submitAnswer,
    nextQuestion, backToDashboard, allItems
}) {
    const questionType = examMode === "MIXED" ? item.recommendedExamType : examMode;
    const questionText =
        difficulty === "NORMAL"
            ? item.dualModeData.normal
            : item.dualModeData.situational;

    const progress = ((index + 1) / total) * 100;

    return (
        <div className="min-h-screen bg-surface-950 relative">
            {/* Top Bar */}
            <div className="sticky top-0 z-50 glass border-b border-surface-700/50 px-4 py-3">
                <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
                    <button
                        onClick={backToDashboard}
                        className="text-surface-400 hover:text-surface-200 text-sm font-medium transition-colors flex items-center gap-1"
                    >
                        ← Exit
                    </button>
                    <div className="flex-1 max-w-md">
                        <div className="flex justify-between text-xs text-surface-400 mb-1">
                            <span>Question {index + 1} of {total}</span>
                            <span className="text-brand-400 font-semibold">Score: {score}/{index + (showFeedback ? 1 : 0)}</span>
                        </div>
                        <div className="h-2 bg-surface-800 rounded-full overflow-hidden">
                            <div
                                className="progress-bar h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-300"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                    <DifficultyToggle difficulty={difficulty} setDifficulty={setDifficulty} />
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 py-8">
                {/* Topic Badge */}
                <div className="flex items-center gap-2 mb-4 animate-fade-in">
                    <span className="px-3 py-1 text-xs font-semibold bg-surface-800 text-surface-300 rounded-full border border-surface-700">
                        {item.topic}
                    </span>
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${
                        questionType === "MCQ" ? "bg-blue-900/30 text-blue-300 border-blue-700/50" :
                        questionType === "MATCH" ? "bg-purple-900/30 text-purple-300 border-purple-700/50" :
                        questionType === "MTF" ? "bg-emerald-900/30 text-emerald-300 border-emerald-700/50" :
                        "bg-amber-900/30 text-amber-300 border-amber-700/50"
                    }`}>
                        {questionType}
                    </span>
                </div>

                {/* Question */}
                <div className="glass rounded-2xl p-6 sm:p-8 mb-6 animate-fade-in" key={`${index}-${difficulty}`}>
                    <p className="text-lg sm:text-xl font-medium text-surface-100 leading-relaxed">
                        {questionText}
                    </p>
                </div>

                {/* Answer Area */}
                {!showFeedback && (
                    <div className="animate-fade-in" key={`answer-${index}`}>
                        {questionType === "MCQ" && (
                            <MCQAnswer item={item} submitAnswer={submitAnswer} allItems={allItems} />
                        )}
                        {questionType === "MATCH" && (
                            <MatchAnswer item={item} submitAnswer={submitAnswer} allItems={allItems} index={index} />
                        )}
                        {questionType === "MTF" && (
                            <MTFAnswer item={item} submitAnswer={submitAnswer} />
                        )}
                        {questionType === "IDENT" && (
                            <IdentAnswer item={item} submitAnswer={submitAnswer} />
                        )}
                    </div>
                )}

                {/* Feedback */}
                {showFeedback && (
                    <div className={`animate-fade-in rounded-2xl p-6 mb-6 border-2 ${
                        showFeedback === "correct"
                            ? "bg-emerald-900/20 border-emerald-500/40"
                            : "bg-red-900/20 border-red-500/40 animate-shake"
                    }`}>
                        <div className="flex items-center gap-3 mb-3">
                            {showFeedback === "correct" ? (
                                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                                    <IconCheck />
                                </div>
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
                                    <IconX />
                                </div>
                            )}
                            <span className={`text-lg font-bold ${showFeedback === "correct" ? "text-emerald-300" : "text-red-300"}`}>
                                {showFeedback === "correct" ? "Correct!" : "Incorrect"}
                            </span>
                        </div>
                        {showFeedback === "wrong" && (
                            <p className="text-sm text-surface-300 mb-2">
                                <span className="text-surface-500">Correct Answer:</span>{" "}
                                <span className="text-emerald-400 font-semibold">{feedbackAnswer}</span>
                            </p>
                        )}
                        <p className="text-xs text-surface-500 italic mt-3 leading-relaxed border-t border-surface-700/50 pt-3">
                            📖 Source: "{item.sourceExcerpt}"
                        </p>
                        <button
                            onClick={nextQuestion}
                            className="mt-4 px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                        >
                            {index + 1 >= total ? "View Results" : "Next Question"} <IconArrow />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

/* ─── MCQ Answer ─── */
function MCQAnswer({ item, submitAnswer, allItems }) {
    const options = useMemo(() => {
        const correct = item.rawComponents.targetAnswer;
        let distractors = item.rawComponents.mcqRelatedTerms || [];
        // If we don't have enough distractors, pull from other items
        if (distractors.length < 3) {
            const others = allItems
                .filter((x) => x.rawComponents.targetAnswer !== correct)
                .map((x) => x.rawComponents.targetAnswer);
            const shuffledOthers = shuffle(others);
            while (distractors.length < 3 && shuffledOthers.length > 0) {
                const candidate = shuffledOthers.pop();
                if (!distractors.includes(candidate)) distractors.push(candidate);
            }
        }
        return shuffle([correct, ...distractors.slice(0, 3)]);
    }, [item]);

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {options.map((opt, i) => (
                <button
                    key={i}
                    id={`mcq-option-${i}`}
                    onClick={() => submitAnswer(opt, opt === item.rawComponents.targetAnswer)}
                    className="p-4 rounded-xl bg-surface-800/60 border border-surface-700/50 text-left text-sm font-medium text-surface-200 hover:bg-brand-600/20 hover:border-brand-500/40 hover:text-brand-200 transition-all duration-200 active:scale-[0.98]"
                >
                    <span className="text-brand-400 font-bold mr-2">{String.fromCharCode(65 + i)}.</span>
                    {opt}
                </button>
            ))}
        </div>
    );
}

/* ─── Matching Answer (simplified single-pair) ─── */
function MatchAnswer({ item, submitAnswer, allItems, index }) {
    const premise = item.rawComponents.matchPremise;
    const correctResponse = item.rawComponents.matchResponse;

    const options = useMemo(() => {
        // Gather 3 distractors from other MATCH items
        const otherMatchItems = allItems.filter(
            (x) => x.rawComponents.matchResponse && x.rawComponents.matchResponse !== correctResponse
        );
        const distractors = shuffle(otherMatchItems).slice(0, 3).map((x) => x.rawComponents.matchResponse);
        return shuffle([correctResponse, ...distractors]);
    }, [item, index]);

    return (
        <div>
            <div className="glass rounded-xl p-4 mb-4 border-l-4 border-brand-500">
                <span className="text-xs text-surface-500 uppercase font-bold">Match This Premise:</span>
                <p className="text-brand-200 font-semibold mt-1">{premise}</p>
            </div>
            <div className="space-y-2">
                {options.map((opt, i) => (
                    <button
                        key={i}
                        id={`match-option-${i}`}
                        onClick={() => submitAnswer(opt, opt === correctResponse)}
                        className="w-full p-4 rounded-xl bg-surface-800/60 border border-surface-700/50 text-left text-sm text-surface-200 hover:bg-purple-600/15 hover:border-purple-500/40 transition-all duration-200 active:scale-[0.99]"
                    >
                        <span className="text-purple-400 font-bold mr-2">{i + 1}.</span>
                        {opt}
                    </button>
                ))}
            </div>
        </div>
    );
}

/* ─── Modified True/False ─── */
function MTFAnswer({ item, submitAnswer }) {
    const [showCorrection, setShowCorrection] = useState(false);
    const [correction, setCorrection] = useState("");
    const trueStatement = item.rawComponents.mtfTrueStatement;
    const falseAlternative = item.rawComponents.mtfFalseAlternative;

    // Randomly decide if we show the TRUE or FALSE statement
    const [showTrue] = useState(() => Math.random() > 0.5);

    const displayStatement = showTrue
        ? trueStatement
        : trueStatement.replace(
            new RegExp(item.rawComponents.targetAnswer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
            falseAlternative
          );

    const handleTrue = () => {
        if (showTrue) {
            submitAnswer("TRUE", true);
        } else {
            submitAnswer("TRUE", false);
        }
    };

    const handleFalse = () => {
        if (!showTrue) {
            setShowCorrection(true);
        } else {
            submitAnswer("FALSE", false);
        }
    };

    const handleCorrectionSubmit = () => {
        const normalizedInput = normalize(correction);
        const normalizedTarget = normalize(item.rawComponents.targetAnswer);
        const isCorrect = normalizedInput === normalizedTarget || normalizedInput.includes(normalizedTarget) || normalizedTarget.includes(normalizedInput);
        submitAnswer(`FALSE (Correction: ${correction})`, isCorrect);
    };

    return (
        <div>
            <div className="glass rounded-xl p-5 mb-5 border-l-4 border-emerald-500">
                <span className="text-xs text-surface-500 uppercase font-bold">Statement:</span>
                <p className="text-surface-100 font-medium mt-2 leading-relaxed">{displayStatement}</p>
            </div>
            {!showCorrection ? (
                <div className="flex gap-3">
                    <button
                        id="mtf-true"
                        onClick={handleTrue}
                        className="flex-1 p-4 rounded-xl bg-emerald-900/20 border border-emerald-700/40 text-emerald-300 font-bold text-lg hover:bg-emerald-800/30 hover:border-emerald-500/60 transition-all active:scale-[0.98]"
                    >
                        ✅ TRUE
                    </button>
                    <button
                        id="mtf-false"
                        onClick={handleFalse}
                        className="flex-1 p-4 rounded-xl bg-red-900/20 border border-red-700/40 text-red-300 font-bold text-lg hover:bg-red-800/30 hover:border-red-500/60 transition-all active:scale-[0.98]"
                    >
                        ❌ FALSE
                    </button>
                </div>
            ) : (
                <div className="animate-fade-in">
                    <p className="text-sm text-amber-300 font-semibold mb-3">
                        You said FALSE — now provide the correction word:
                    </p>
                    <div className="flex gap-3">
                        <input
                            id="mtf-correction"
                            type="text"
                            value={correction}
                            onChange={(e) => setCorrection(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && correction.trim() && handleCorrectionSubmit()}
                            placeholder="Type the correct term..."
                            className="flex-1 px-4 py-3 rounded-xl bg-surface-800 border border-surface-600 text-surface-100 placeholder-surface-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 font-medium"
                            autoFocus
                        />
                        <button
                            onClick={handleCorrectionSubmit}
                            disabled={!correction.trim()}
                            className="px-6 py-3 rounded-xl bg-brand-600 text-white font-bold hover:bg-brand-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Submit
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ─── Identification Answer ─── */
function IdentAnswer({ item, submitAnswer }) {
    const [answer, setAnswer] = useState("");

    const handleSubmit = () => {
        if (!answer.trim()) return;
        const acceptable = item.rawComponents.identAcceptableAnswers || [item.rawComponents.targetAnswer];
        const normalizedInput = normalize(answer);
        const isCorrect = acceptable.some((a) => normalize(a) === normalizedInput);
        submitAnswer(answer, isCorrect);
    };

    return (
        <div>
            <div className="flex gap-3">
                <input
                    id="ident-input"
                    type="text"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && answer.trim() && handleSubmit()}
                    placeholder="Type your answer..."
                    className="flex-1 px-5 py-4 rounded-xl bg-surface-800 border border-surface-600 text-surface-100 placeholder-surface-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 text-lg font-medium"
                    autoFocus
                />
                <button
                    id="ident-submit"
                    onClick={handleSubmit}
                    disabled={!answer.trim()}
                    className="px-8 py-4 rounded-xl bg-gradient-to-r from-brand-500 to-brand-700 text-white font-bold text-lg hover:from-brand-400 hover:to-brand-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.97]"
                >
                    Submit
                </button>
            </div>
            <p className="text-xs text-surface-500 mt-2 ml-1">
                💡 Case-insensitive matching. Press Enter to submit.
            </p>
        </div>
    );
}

/* ═══════════════════════════════════════════
   REVIEW SCREEN
   ═══════════════════════════════════════════ */
function ReviewScreen({ userAnswers, score, total, backToDashboard }) {
    const percentage = Math.round((score / total) * 100);
    const [filter, setFilter] = useState("ALL"); // ALL | CORRECT | WRONG

    const filtered = useMemo(() => {
        if (filter === "CORRECT") return userAnswers.filter((a) => a.isCorrect);
        if (filter === "WRONG") return userAnswers.filter((a) => !a.isCorrect);
        return userAnswers;
    }, [userAnswers, filter]);

    const gradeEmoji =
        percentage >= 90 ? "🏆" :
        percentage >= 75 ? "🎉" :
        percentage >= 50 ? "📈" : "💪";

    const gradeColor =
        percentage >= 90 ? "text-emerald-400" :
        percentage >= 75 ? "text-brand-400" :
        percentage >= 50 ? "text-amber-400" : "text-red-400";

    return (
        <div className="min-h-screen bg-surface-950">
            <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
                {/* Score Header */}
                <div className="text-center mb-10 animate-fade-in">
                    <div className="text-6xl mb-4">{gradeEmoji}</div>
                    <h1 className="text-3xl font-black gradient-text mb-2">Exam Complete</h1>
                    <div className={`text-5xl font-black ${gradeColor} mb-2`}>
                        {score} / {total}
                    </div>
                    <div className="text-surface-400 text-sm">
                        {percentage}% accuracy — {userAnswers.filter((a) => a.isCorrect).length} correct, {userAnswers.filter((a) => !a.isCorrect).length} incorrect
                    </div>
                </div>

                {/* Stats Bar */}
                <div className="glass rounded-2xl p-4 mb-6 flex items-center justify-center gap-6 flex-wrap animate-fade-in">
                    <div className="text-center">
                        <div className="text-2xl font-black text-emerald-400">{userAnswers.filter((a) => a.isCorrect).length}</div>
                        <div className="text-xs text-surface-500">Correct</div>
                    </div>
                    <div className="w-px h-8 bg-surface-700" />
                    <div className="text-center">
                        <div className="text-2xl font-black text-red-400">{userAnswers.filter((a) => !a.isCorrect).length}</div>
                        <div className="text-xs text-surface-500">Incorrect</div>
                    </div>
                    <div className="w-px h-8 bg-surface-700" />
                    <div className="text-center">
                        <div className="text-2xl font-black text-brand-400">{total}</div>
                        <div className="text-xs text-surface-500">Total</div>
                    </div>
                </div>

                {/* Filter Buttons */}
                <div className="flex gap-2 mb-6 justify-center animate-fade-in">
                    {["ALL", "CORRECT", "WRONG"].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                filter === f
                                    ? "bg-brand-600 text-white"
                                    : "bg-surface-800 text-surface-400 hover:bg-surface-700"
                            }`}
                        >
                            {f === "ALL" ? `All (${userAnswers.length})` : f === "CORRECT" ? `✅ Correct (${userAnswers.filter((a) => a.isCorrect).length})` : `❌ Wrong (${userAnswers.filter((a) => !a.isCorrect).length})`}
                        </button>
                    ))}
                </div>

                {/* Review Items */}
                <div className="space-y-4">
                    {filtered.map((entry, i) => (
                        <div
                            key={i}
                            className={`glass rounded-xl p-5 border-l-4 animate-fade-in ${
                                entry.isCorrect ? "border-emerald-500" : "border-red-500"
                            }`}
                            style={{ animationDelay: `${i * 30}ms` }}
                        >
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <div className="flex items-center gap-2">
                                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                                        entry.isCorrect ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                                    }`}>
                                        {entry.isCorrect ? <IconCheck /> : <IconX />}
                                    </span>
                                    <span className="text-xs text-surface-500 font-mono">#{i + 1}</span>
                                    <span className="px-2 py-0.5 text-xs bg-surface-800 text-surface-400 rounded-full">{entry.item.topic}</span>
                                </div>
                                <span className={`px-2 py-0.5 text-xs rounded-full font-mono ${
                                    entry.difficulty === "NORMAL" ? "bg-emerald-900/30 text-emerald-400" : "bg-amber-900/30 text-amber-400"
                                }`}>
                                    {entry.difficulty}
                                </span>
                            </div>

                            <p className="text-sm text-surface-200 mb-3 leading-relaxed">
                                {entry.difficulty === "NORMAL" ? entry.item.dualModeData.normal : entry.item.dualModeData.situational}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs mb-3">
                                <div className={`p-2 rounded-lg ${entry.isCorrect ? "bg-emerald-900/20" : "bg-red-900/20"}`}>
                                    <span className="text-surface-500">Your Answer:</span>
                                    <div className={`font-semibold mt-0.5 ${entry.isCorrect ? "text-emerald-300" : "text-red-300"}`}>
                                        {entry.userAnswer}
                                    </div>
                                </div>
                                <div className="p-2 rounded-lg bg-emerald-900/15">
                                    <span className="text-surface-500">Correct Answer:</span>
                                    <div className="font-semibold mt-0.5 text-emerald-300">{entry.correctAnswer}</div>
                                </div>
                            </div>

                            <details className="group">
                                <summary className="text-xs text-surface-500 cursor-pointer hover:text-surface-300 transition-colors">
                                    📖 View Source Text
                                </summary>
                                <p className="text-xs text-surface-500 mt-2 italic leading-relaxed pl-4 border-l-2 border-surface-700">
                                    {entry.item.sourceExcerpt}
                                </p>
                            </details>
                        </div>
                    ))}
                </div>

                {/* Back Button */}
                <div className="text-center mt-10 animate-fade-in">
                    <button
                        id="back-to-dashboard"
                        onClick={backToDashboard}
                        className="px-10 py-4 rounded-2xl bg-gradient-to-r from-brand-500 to-brand-700 text-white font-bold text-lg shadow-xl shadow-brand-500/30 hover:shadow-brand-500/50 hover:scale-105 transition-all active:scale-95"
                    >
                        🏠 Return to Dashboard
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ─── Mount ─── */
ReactDOM.createRoot(document.getElementById("root")).render(<App />);
