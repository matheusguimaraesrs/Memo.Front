"use client";

import { useId, useState, type FormEvent } from "react";
import FieldError from "@/src/components/ui/FieldError";
import {
  ApiError,
  clearFieldValidationErrors,
  getFieldValidationErrors,
} from "@/src/services/api";
import type { Seller, SellerInput } from "@/src/types/seller";

interface UpdateSellerFormProps {
  seller: Seller;
  onSubmit: (data: SellerInput) => Promise<void>;
  onCancel: () => void;
}

export default function UpdateSellerForm({
  seller,
  onSubmit,
  onCancel,
}: UpdateSellerFormProps) {
  const nameId = useId();
  const loginId = useId();
  const passwordId = useId();
  const [name, setName] = useState(seller.name);
  const [login, setLogin] = useState(seller.login);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const nameErrors = getFieldValidationErrors(fieldErrors, "Name");
  const loginErrors = getFieldValidationErrors(fieldErrors, "Login");
  const passwordErrors = getFieldValidationErrors(fieldErrors, "Password");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const trimmedName = name.trim();
    const trimmedLogin = login.trim();

    setSaving(true);
    try {
      await onSubmit({ name: trimmedName, login: trimmedLogin, password });
    } catch (submitError: unknown) {
      if (submitError instanceof ApiError) {
        const validationErrors = submitError.validationErrors;
        const hasFieldErrors = ["Name", "Login", "Password"]
          .some((field) => getFieldValidationErrors(validationErrors, field).length > 0);

        if (hasFieldErrors) {
          setFieldErrors(validationErrors);
        } else {
          setError(submitError.message);
        }
      } else {
        setError(
          submitError instanceof Error
            ? submitError.message
            : "Não foi possível atualizar o vendedor.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="space-y-2">
        <label htmlFor={nameId} className="block text-sm font-medium">
          Nome
        </label>
        <input
          id={nameId}
          name="name"
          type="text"
          required
          autoComplete="name"
          value={name}
          aria-invalid={nameErrors.length > 0}
          aria-describedby={nameErrors.length > 0 ? `${nameId}-errors` : undefined}
          onChange={(event) => {
            setName(event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "Name"));
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <FieldError id={`${nameId}-errors`} messages={nameErrors} />
        <p className="text-xs text-muted">Máximo de 100 caracteres.</p>
      </div>

      <div className="space-y-2">
        <label htmlFor={loginId} className="block text-sm font-medium">
          Login
        </label>
        <input
          id={loginId}
          name="login"
          type="text"
          required
          autoComplete="username"
          value={login}
          aria-invalid={loginErrors.length > 0}
          aria-describedby={loginErrors.length > 0 ? `${loginId}-errors` : undefined}
          onChange={(event) => {
            setLogin(event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "Login"));
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <FieldError id={`${loginId}-errors`} messages={loginErrors} />
        <p className="text-xs text-muted">Máximo de 15 caracteres.</p>
      </div>

      <div className="space-y-2">
        <label htmlFor={passwordId} className="block text-sm font-medium">
          Senha
        </label>
        <div className="relative">
          <input
            id={passwordId}
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="new-password"
            value={password}
            aria-invalid={passwordErrors.length > 0}
            aria-describedby={passwordErrors.length > 0 ? `${passwordId}-errors` : undefined}
            onChange={(event) => {
              setPassword(event.target.value);
              setFieldErrors((current) => clearFieldValidationErrors(current, "Password"));
            }}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 pr-11 text-foreground outline-none focus:border-primary"
          />
          <button
            type="button"
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((isVisible) => !isVisible)}
            disabled={saving}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary disabled:opacity-50"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {showPassword && <path d="m3 3 18 18" />}
            </svg>
          </button>
        </div>
        <FieldError id={`${passwordId}-errors`} messages={passwordErrors} />
        <p className="text-xs text-muted">
          Necessária para salvar as alterações. Máximo de 20 caracteres.
        </p>
      </div>

      <div className="flex justify-end gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}
