import { Choice } from "../../../components/common/Choice";
import { useTexts } from "../../../i18n/LanguageProvider";
import { type ListFilter, listTags } from "../tags";

interface Props {
  records: readonly { readonly tags: readonly string[] }[];
  value: ListFilter;
  onChange: (filter: ListFilter) => void;
  hasFavorites?: boolean;
}

/** Shows nothing when there is nothing to choose between. */
export function TagFilter({ records, value, onChange, hasFavorites = false }: Props) {
  const t = useTexts();
  const tags = listTags(records);
  if (tags.length === 0 && !hasFavorites) return null;
  return (
    <Choice<ListFilter>
      label={t.common.show}
      isOneLine
      options={[
        { value: "all", label: t.common.all },
        ...(hasFavorites
          ? [{ value: "favorites", label: t.common.favorites, icon: "star" } as const]
          : []),
        ...tags.map((tag) => ({ value: `tag:${tag}`, label: tag, icon: "tag" }) as const),
      ]}
      value={value}
      onChange={onChange}
    />
  );
}
