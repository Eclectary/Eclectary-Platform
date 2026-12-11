import '../styles/search-department-select.css';

interface SearchDepartmentSelectProps {
  value: string;
  onChange: (value: string) => void;
}

export const SEARCH_DEPARTMENTS = [
  {
    id: '',
    name: 'All Departments',
  },
  {
    id: 'purely-handmade',
    name: 'Purely Handmade',
  },
  {
    id: 'digital-creations',
    name: 'Digital Creations',
  },
  {
    id: 'custom-printing',
    name: 'Custom Printing',
  },
];

export function normalizeSearchDepartment(
  value: string | null
): string {
  return SEARCH_DEPARTMENTS.some(
    (department) => department.id === value
  )
    ? value ?? ''
    : '';
}

function SearchDepartmentSelect({
  value,
  onChange,
}: SearchDepartmentSelectProps) {
  return (
    <div className="search-department-select">
      <select
        className="search-department-select__input"
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        aria-label="Search department"
      >
        {SEARCH_DEPARTMENTS.map((department) => (
          <option
            key={department.id || 'all'}
            value={department.id}
          >
            {department.name}
          </option>
        ))}
      </select>

      <svg
        className="search-department-select__chevron"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 9L12 15L18 9" />
      </svg>
    </div>
  );
}

export default SearchDepartmentSelect;