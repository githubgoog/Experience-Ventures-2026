// Ported from postpartum-demo/src/components/TypingIndicator.tsx; right-aligned
// in blue-tinted gray because, from the nurse's view, it is the AI that is typing.
export function TypingIndicator() {
  return (
    <div className="bubble-in mt-2 flex flex-col items-end" aria-label="AI assistant is typing">
      <div className="flex items-center gap-1 rounded-[18px] bg-[#E9E9EB] px-3.5 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="typing-dot h-2 w-2 rounded-full bg-[#8E8E93]"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  )
}
