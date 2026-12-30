import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";

interface EmojiItem {
  char: string;
  keywords: string;
}

interface EmojiCategory {
  id: string;
  icon: string;
  label: string;
  items: EmojiItem[];
}

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "love",
    icon: "❤️",
    label: "Aşk & Kalp",
    items: [
      { char: "❤️", keywords: "kalp ask sevgi heart love" },
      { char: "🩷", keywords: "pembe kalp pink heart" },
      { char: "🧡", keywords: "turuncu kalp orange heart" },
      { char: "💛", keywords: "sari kalp yellow heart" },
      { char: "💚", keywords: "yesil kalp green heart" },
      { char: "🩵", keywords: "mavi kalp light blue heart" },
      { char: "💙", keywords: "mavi kalp blue heart" },
      { char: "💜", keywords: "mor kalp purple heart" },
      { char: "🖤", keywords: "siyah kalp black heart" },
      { char: "🤍", keywords: "beyaz kalp white heart" },
      { char: "❤️‍🔥", keywords: "atesli kalp fire heart" },
      { char: "💕", keywords: "cift kalp two hearts" },
      { char: "💞", keywords: "donen kalp revolving hearts" },
      { char: "💓", keywords: "atan kalp beating heart" },
      { char: "💗", keywords: "buyuyen kalp growing heart" },
      { char: "💖", keywords: "parlayan kalp sparkling heart" },
      { char: "💘", keywords: "oklu kalp cupid" },
      { char: "💝", keywords: "hediye kalp gift heart" },
      { char: "🥰", keywords: "asik sevgi smiling hearts" },
      { char: "😍", keywords: "kalp goz heart eyes" },
      { char: "😘", keywords: "opucuk kiss" },
      { char: "😗", keywords: "opucuk kiss" },
      { char: "😚", keywords: "utangac opucuk blush kiss" },
      { char: "🤗", keywords: "sarilma hug" },
      { char: "🫂", keywords: "sarilma people hugging" },
      { char: "💋", keywords: "dudak opucuk kiss mark" },
      { char: "🌹", keywords: "gul cicek rose" },
      { char: "🌷", keywords: "lale cicek tulip" },
      { char: "💐", keywords: "buket cicek bouquet" },
      { char: "💍", keywords: "yuzuk ring" },
    ],
  },
  {
    id: "faces",
    icon: "😊",
    label: "Yüzler",
    items: [
      { char: "😀", keywords: "gulme mutlu grin happy" },
      { char: "😃", keywords: "gulme smile" },
      { char: "😄", keywords: "gulme laugh" },
      { char: "😁", keywords: "siritma grin" },
      { char: "😆", keywords: "kahkaha xd laugh" },
      { char: "😅", keywords: "terli gulme sweat smile" },
      { char: "😂", keywords: "aglayarak gulme joy lol" },
      { char: "🤣", keywords: "yerlere yatma rofl" },
      { char: "😊", keywords: "tatli gulumseme blush" },
      { char: "😇", keywords: "melek angel" },
      { char: "🙂", keywords: "hafif gulme slight smile" },
      { char: "🙃", keywords: "ters yuz upside down" },
      { char: "😉", keywords: "goz kirpma wink" },
      { char: "😌", keywords: "huzurlu relieved" },
      { char: "😋", keywords: "lezzetli yum" },
      { char: "😛", keywords: "dil cikarma tongue" },
      { char: "😜", keywords: "goz kirpma dil wink tongue" },
      { char: "🤪", keywords: "cilgin crazy" },
      { char: "🤨", keywords: "kas kaldirma raised eyebrow" },
      { char: "🧐", keywords: "inceleme monocle" },
      { char: "🤓", keywords: "gozluklu nerd" },
      { char: "😎", keywords: "havali cool sunglasses" },
      { char: "🥳", keywords: "parti kutlama party" },
      { char: "😏", keywords: "sinsi smirk" },
      { char: "😒", keywords: "sikilmis unamused" },
      { char: "😞", keywords: "uzgun disappointed" },
      { char: "😔", keywords: "dusunceli uzgun pensive" },
      { char: "😟", keywords: "endiseli worried" },
      { char: "😕", keywords: "kafasi karisik confused" },
      { char: "🥺", keywords: "yalvaran masum pleading" },
      { char: "😢", keywords: "aglama cry" },
      { char: "😭", keywords: "cok aglama sob" },
      { char: "😤", keywords: "sinirli huff" },
      { char: "😠", keywords: "kizgin angry" },
      { char: "😡", keywords: "cok kizgin rage" },
      { char: "🤯", keywords: "kafa patlama mind blown" },
      { char: "😳", keywords: "sasirmis utangac flushed" },
      { char: "🥵", keywords: "sicak hot" },
      { char: "🥶", keywords: "soguk cold" },
      { char: "😱", keywords: "korku scream" },
      { char: "😴", keywords: "uyku sleep" },
      { char: "🥱", keywords: "esneme yawn" },
      { char: "🤔", keywords: "dusunme thinking" },
      { char: "🤭", keywords: "kikir kikirdama giggle" },
      { char: "🤫", keywords: "sus gizli shush secret" },
      { char: "🫠", keywords: "erime melting" },
      { char: "🫶", keywords: "el kalp heart hands" },
      { char: "👀", keywords: "gozler eyes look" },
    ],
  },
  {
    id: "hands",
    icon: "👍",
    label: "Eller",
    items: [
      { char: "👍", keywords: "tamam begeni thumbs up ok" },
      { char: "👎", keywords: "begenmeme thumbs down" },
      { char: "👏", keywords: "alkis clap" },
      { char: "🙌", keywords: "yasasin hooray" },
      { char: "🤝", keywords: "tokalasma handshake" },
      { char: "🙏", keywords: "lutfen tesekkur pray thanks" },
      { char: "✌️", keywords: "baris zafer peace" },
      { char: "🤞", keywords: "sans fingers crossed" },
      { char: "🤟", keywords: "seni seviyorum love you" },
      { char: "👌", keywords: "mukemmel ok" },
      { char: "👋", keywords: "selam el sallama wave hi" },
      { char: "💪", keywords: "guc kas muscle" },
      { char: "☝️", keywords: "isaret point up" },
      { char: "🫡", keywords: "asker selami salute" },
      { char: "🤦", keywords: "yuzune vurma facepalm" },
      { char: "🤷", keywords: "bilmem shrug" },
      { char: "🔥", keywords: "ates harika fire lit" },
      { char: "✨", keywords: "parilti sparkles" },
      { char: "💯", keywords: "yuzde yuz 100" },
      { char: "🎉", keywords: "konfeti kutlama tada" },
      { char: "🎊", keywords: "parti confetti" },
      { char: "🎈", keywords: "balon balloon" },
      { char: "🎁", keywords: "hediye gift" },
      { char: "🏆", keywords: "kupa trophy" },
    ],
  },
  {
    id: "nature",
    icon: "🌙",
    label: "Gece & Doğa",
    items: [
      { char: "🌙", keywords: "ay gece moon night" },
      { char: "⭐", keywords: "yildiz star" },
      { char: "🌟", keywords: "parlak yildiz glowing star" },
      { char: "💫", keywords: "kayan yildiz dizzy" },
      { char: "☀️", keywords: "gunes gunaydin sun morning" },
      { char: "🌅", keywords: "gun dogumu sunrise" },
      { char: "🌇", keywords: "gun batimi sunset" },
      { char: "🌈", keywords: "gokkusagi rainbow" },
      { char: "☁️", keywords: "bulut cloud" },
      { char: "🌧️", keywords: "yagmur rain" },
      { char: "❄️", keywords: "kar snow" },
      { char: "⚡", keywords: "simsek lightning" },
      { char: "🌸", keywords: "kiraz cicegi cherry blossom" },
      { char: "🌻", keywords: "aycicegi sunflower" },
      { char: "🍀", keywords: "yonca sans clover" },
      { char: "🦋", keywords: "kelebek butterfly" },
      { char: "🐱", keywords: "kedi cat" },
      { char: "🐶", keywords: "kopek dog" },
      { char: "🐻", keywords: "ayi bear" },
      { char: "🐼", keywords: "panda" },
    ],
  },
  {
    id: "food",
    icon: "☕",
    label: "Yiyecek & Keyif",
    items: [
      { char: "☕", keywords: "kahve cay coffee tea" },
      { char: "🍵", keywords: "cay yesil cay tea" },
      { char: "🧋", keywords: "bubble tea boba" },
      { char: "🍷", keywords: "sarap wine" },
      { char: "🥂", keywords: "serefe cheers" },
      { char: "🍕", keywords: "pizza" },
      { char: "🍔", keywords: "hamburger burger" },
      { char: "🍟", keywords: "patates fries" },
      { char: "🍣", keywords: "susi sushi" },
      { char: "🍜", keywords: "ramen corba" },
      { char: "🍫", keywords: "cikolata chocolate" },
      { char: "🍰", keywords: "pasta kek cake" },
      { char: "🍪", keywords: "kurabiye cookie" },
      { char: "🍓", keywords: "cilek strawberry" },
      { char: "🍒", keywords: "kiraz cherry" },
      { char: "🍿", keywords: "misir film popcorn movie" },
      { char: "🎬", keywords: "film sinema movie" },
      { char: "🎵", keywords: "muzik sarki music" },
      { char: "🎧", keywords: "kulaklik muzik headphones" },
      { char: "🎮", keywords: "oyun game" },
    ],
  },
];

interface EmojiPickerProps {
  open: boolean;
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export function EmojiPicker({ open, onSelect, onClose }: EmojiPickerProps) {
  const [activeCategory, setActiveCategory] = useState(EMOJI_CATEGORIES[0].id);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onClose]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return (
        EMOJI_CATEGORIES.find((c) => c.id === activeCategory)?.items ?? []
      );
    }
    return EMOJI_CATEGORIES.flatMap((c) => c.items).filter(
      (item) =>
        item.char.includes(q) || item.keywords.toLowerCase().includes(q)
    );
  }, [activeCategory, query]);

  if (!open) return null;

  return (
    <div
      ref={containerRef}
      className="absolute bottom-16 left-4 z-40 w-80 overflow-hidden rounded-2xl border shadow-2xl"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        color: "var(--text-primary)",
      }}
    >
      {/* Search */}
      <div
        className="border-b p-2.5"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div
          className="flex items-center gap-2 rounded-xl border px-2.5 py-1.5"
          style={{
            backgroundColor: "var(--bg-input)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <Search
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Emoji ara (örn. kalp, kahve, gece)..."
            autoFocus
            className="w-full bg-transparent text-xs outline-none"
            style={{ color: "var(--text-primary)" }}
          />
        </div>
      </div>

      {/* Category tabs */}
      {!query.trim() && (
        <div
          className="grid grid-cols-5 border-b px-1.5 py-1"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {EMOJI_CATEGORIES.map((cat) => {
            const active = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                title={cat.label}
                className="cursor-pointer rounded-lg py-1.5 text-base transition"
                style={{
                  backgroundColor: active ? "var(--bg-input)" : "transparent",
                }}
              >
                {cat.icon}
              </button>
            );
          })}
        </div>
      )}

      {/* Emoji grid (fixed height so popover size never jumps between categories) */}
      <div className="grid h-56 content-start grid-cols-7 gap-1 overflow-y-auto p-2.5">
        {filteredItems.length === 0 ? (
          <div
            className="col-span-7 py-6 text-center text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            Emoji bulunamadı
          </div>
        ) : (
          filteredItems.map((item, idx) => (
            <button
              key={`${item.char}-${idx}`}
              type="button"
              onClick={() => onSelect(item.char)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-xl transition hover:scale-115"
              style={{ backgroundColor: "transparent" }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "var(--bg-input)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              {item.char}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
