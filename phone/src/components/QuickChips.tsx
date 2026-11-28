interface Props {
  options: readonly string[];
  onPick: (text: string) => void;
}

export default function QuickChips({ options, onPick }: Props) {
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto px-3 pb-2 pt-1.5">
      {options.map((text) => (
        <button
          key={text}
          type="button"
          onClick={() => onPick(text)}
          className="max-w-[240px] shrink-0 truncate rounded-full border border-[#0A84FF]/40 bg-white px-3 py-1.5 text-[13px] text-[#0A84FF] transition-colors hover:bg-[#0A84FF]/5 active:bg-[#0A84FF]/10"
          title={text}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
