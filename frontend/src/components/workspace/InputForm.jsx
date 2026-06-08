import React, { useState } from "react";
import { Sparkles } from "lucide-react";

const TEXT_FIELDS = [
  {
    key: "process_name",
    label: "Process Name",
    placeholder: "e.g., Client Onboarding — Phase 1",
    helper: "Name the specific process to be documented.",
    min: 5,
  },
  {
    key: "department",
    label: "Department",
    placeholder: "e.g., Operations, Customer Success, Finance",
    helper: "Which department owns this process?",
    min: 1,
  },
  {
    key: "process_owner",
    label: "Process Owner",
    placeholder: "e.g., Head of Customer Success",
    helper: "Person accountable for maintaining this process.",
    min: 1,
  },
];

const DESCRIPTION_MIN = 50;
const STEPS_MIN = 20;

const initialState = {
  process_name: "",
  department: "",
  process_owner: "",
  process_description: "",
  current_steps: "",
};

function Counter({ value, min, testId }) {
  const len = value.trim().length;
  const ok = len >= min;
  return (
    <span
      data-testid={testId}
      className={`text-[10px] font-mono tabular-nums tracking-wider ${
        ok ? "text-primary" : "text-muted-foreground"
      }`}
    >
      {len}/{min}
    </span>
  );
}

export default function InputForm({ onSubmit, loading }) {
  const [values, setValues] = useState(initialState);
  const [errors, setErrors] = useState({});

  const setField = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: null }));
  };

  const validate = () => {
    const e = {};
    Object.keys(initialState).forEach((k) => {
      if (!values[k].trim()) e[k] = "Required";
    });
    if (!e.process_name && values.process_name.trim().length < 5) {
      e.process_name = "At least 5 characters.";
    }
    if (!e.process_description && values.process_description.trim().length < DESCRIPTION_MIN) {
      e.process_description = `Add more detail (${values.process_description.trim().length}/${DESCRIPTION_MIN} characters).`;
    }
    if (!e.current_steps && values.current_steps.trim().length < STEPS_MIN) {
      e.current_steps = `Add more detail (${values.current_steps.trim().length}/${STEPS_MIN} characters).`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    onSubmit(values);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
      data-testid="process-input-form"
    >
      <div className="grid sm:grid-cols-3 gap-5">
        {TEXT_FIELDS.map((f) => (
          <div key={f.key} className="flex flex-col">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor={f.key}
                className="text-xs font-medium text-foreground/90 uppercase tracking-[0.14em]"
              >
                {f.label}
              </label>
              <Counter
                value={values[f.key]}
                min={f.min}
                testId={`counter-${f.key}`}
              />
            </div>
            <input
              id={f.key}
              type="text"
              value={values[f.key]}
              onChange={setField(f.key)}
              placeholder={f.placeholder}
              data-testid={`input-${f.key}`}
              className="bg-input border border-border rounded-md px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
            />
            <span className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
              {errors[f.key] ? (
                <span className="text-red-400">{errors[f.key]}</span>
              ) : (
                f.helper
              )}
            </span>
          </div>
        ))}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="process_description"
            className="text-xs font-medium text-foreground/90 uppercase tracking-[0.14em] block"
          >
            Process Description
          </label>
          <Counter
            value={values.process_description}
            min={DESCRIPTION_MIN}
            testId="counter-process_description"
          />
        </div>
        <textarea
          id="process_description"
          rows={3}
          value={values.process_description}
          onChange={setField("process_description")}
          placeholder="e.g., The sequence of events from a closed-won deal through to the first customer kickoff call — what we want to formalise and where the friction currently lives."
          data-testid="input-process_description"
          className="w-full bg-input border border-border rounded-md px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors resize-y"
        />
        <span className="text-[11px] text-muted-foreground mt-1.5 block leading-snug">
          {errors.process_description ? (
            <span className="text-red-400">{errors.process_description}</span>
          ) : (
            "High-level overview of the process and the outcome it should deliver."
          )}
        </span>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="current_steps"
            className="text-xs font-medium text-foreground/90 uppercase tracking-[0.14em] block"
          >
            Current Steps (Unstructured)
          </label>
          <Counter
            value={values.current_steps}
            min={STEPS_MIN}
            testId="counter-current_steps"
          />
        </div>
        <textarea
          id="current_steps"
          rows={8}
          value={values.current_steps}
          onChange={setField("current_steps")}
          placeholder={`e.g.\n- Sales rep marks deal as Closed-Won in CRM\n- Zapier creates a project folder in Drive\n- PM sends welcome email + intake form\n- Kickoff call scheduled within 5 business days\n- Account manager set as long-term owner`}
          data-testid="input-current_steps"
          className="w-full bg-input border border-border rounded-md px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors resize-y leading-relaxed"
        />
        <span className="text-[11px] text-muted-foreground mt-1.5 block leading-snug">
          {errors.current_steps ? (
            <span className="text-red-400">{errors.current_steps}</span>
          ) : (
            "Dump everything you know — bullets, half-thoughts, tooling. The AI will organise it."
          )}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          data-testid="generate-button"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-[#4FE0D4] disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-md px-5 py-2.5 text-sm font-semibold"
        >
          <Sparkles className="h-4 w-4" />
          {loading ? "Architecting…" : "Generate Process Architecture"}
        </button>
        <span className="text-[11px] text-muted-foreground">
          Generates 7 artefacts (6 documents + flow diagram) · ~30–60s · Claude Sonnet 4.5
        </span>
      </div>
    </form>
  );
}
