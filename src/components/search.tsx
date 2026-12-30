import { RegionSelect } from "@grandline/ui/location";
import { normalizeSearch, type DirectorySearch } from "../lib/contracts";
import { categories, groups } from "../lib/categories";
export function Search({
  initial = {},
  onSearch,
  label = "Find providers",
}: {
  initial?: DirectorySearch;
  label?: string;
  onSearch: (search: DirectorySearch) => void;
}) {
  return (
    <form
      className="search-panel"
      aria-label="Find automotive services"
      key={JSON.stringify(initial)}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        onSearch(normalizeSearch(Object.fromEntries(form)));
      }}
    >
      <label>
        Product or service
        <input
          name="q"
          defaultValue={initial.q}
          placeholder="e.g. engine repair"
          maxLength={120}
        />
      </label>
      <RegionSelect initial={initial.region} />
      <label>
        Location
        <input
          name="location"
          defaultValue={initial.location}
          placeholder="Town or district"
          maxLength={120}
        />
      </label>
      <label>
        Business category
        <select name="category" defaultValue={initial.category || ""}>
          <option value="">All categories</option>
          {groups.map(([group, title]) => (
            <optgroup key={group} label={title}>
              {categories
                .filter((row) => row[3] === group)
                .map(([slug, name]) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <button className="button" type="submit">
        {label}
      </button>
    </form>
  );
}
