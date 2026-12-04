
import { useState } from "react";
import { intentions } from "../data/intentions";

interface ProductIntentionFieldsProps {
  value: string[];
  onChange: (intentions: string[]) => void;
}

const standardIntentions: readonly string[] = intentions;

function ProductIntentionFields({
  value,
  onChange,
}: ProductIntentionFieldsProps) {
  const [customInput, setCustomInput] = useState("");

  const primary =
    value.find((item) => standardIntentions.includes(item)) ?? "";

  const customIntentions = value.filter(
    (item) => !standardIntentions.includes(item)
  );

  const changePrimary = (nextPrimary: string) => {
    onChange(
      nextPrimary
        ? [nextPrimary, ...customIntentions]
        : [...customIntentions]
    );
  };

  const addCustomIntention = () => {
    const newIntention = customInput.trim();

    if (!newIntention || customIntentions.length >= 5) return;

    const alreadyExists = value.some(
      (item) => item.toLowerCase() === newIntention.toLowerCase()
    );

    if (alreadyExists) return;

    onChange([...value, newIntention]);
    setCustomInput("");
  };

  const removeCustomIntention = (intention: string) => {
    onChange(value.filter((item) => item !== intention));
  };

  return (
    <fieldset className="product-intentions">
      <legend>Product Intentions</legend>

      <label htmlFor="product-primary-intention">
        Primary Intention
      </label>

      <select
        id="product-primary-intention"
        value={primary}
        onChange={(event) => changePrimary(event.target.value)}
      >
        <option value="">Select an intention</option>

        {intentions.map((intention) => (
          <option key={intention} value={intention}>
            {intention === "Other Intentions"
              ? "Other / Not Listed"
              : intention}
          </option>
        ))}
      </select>

      <label htmlFor="product-custom-intention">
        Additional / Custom Intentions
      </label>

      <p>
        Add up to five custom intentions that describe your product.
      </p>

      <div className="product-intentions__input">
        <input
          id="product-custom-intention"
          type="text"
          maxLength={60}
          value={customInput}
          placeholder="e.g. Ancestral Connection"
          onChange={(event) => setCustomInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCustomIntention();
            }
          }}
        />

        <button
          type="button"
          onClick={addCustomIntention}
          disabled={customIntentions.length >= 5}
        >
          Add
        </button>
      </div>

      <p>{customIntentions.length} of 5 custom intentions</p>

      {customIntentions.length > 0 && (
        <ul className="product-intentions__tags">
          {customIntentions.map((intention) => (
            <li key={intention}>
              <span>{intention}</span>
              <button
                type="button"
                aria-label={`Remove ${intention}`}
                onClick={() => removeCustomIntention(intention)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

export default ProductIntentionFields;
