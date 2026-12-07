"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from "react";
import { Controller, useForm, type FieldPath, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  CircleCheck,
  LoaderCircle,
  LockKeyhole,
  Send,
} from "lucide-react";
import { formatMoney } from "@/lib/domain";
import { brazilianStates, proposalCustomerSchema, type ProposalCustomer } from "@/lib/validation";
import { CommercialSummary, ProposalSummary, type ProposalSelection } from "./proposal-summary";

type FormField = FieldPath<ProposalCustomer>;

const steps = [
  { label: "Proposta", title: "Resumo da proposta" },
  { label: "Dados pessoais", title: "Dados pessoais" },
  { label: "Endereço", title: "Seu endereço" },
  { label: "Informações", title: "Informações complementares" },
  { label: "Confirmação", title: "Confira e envie" },
];

const stepFields: FormField[][] = [
  [],
  ["full_name", "cpf", "birth_date", "phone", "whatsapp", "email"],
  ["postal_code", "street", "street_number", "complement", "neighborhood", "city", "state"],
  ["profession", "occupation", "purpose", "use_type", "monthly_income", "has_cnh_a"],
];

type ProposalFormProps = ProposalSelection & {
  canSubmit: boolean;
  isDemo: boolean;
};

export function ProposalForm({ canSubmit, isDemo, ...selection }: ProposalFormProps) {
  const [step, setStep] = useState(0);
  const [protocol, setProtocol] = useState<string>();
  const [submitError, setSubmitError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const previousView = useRef({ step, protocol });
  const pending = useRef(false);
  const submissionId = useRef<string>(null);
  const { control, register, trigger, handleSubmit, getValues, formState } = useForm<ProposalCustomer>({
    resolver: zodResolver(proposalCustomerSchema),
    defaultValues: {
      monthly_income: null,
      privacy_accepted: false,
      contact_authorized: false,
    },
  });
  const { errors, isSubmitting } = formState;

  useEffect(() => {
    if (previousView.current.step !== step || previousView.current.protocol !== protocol) {
      heading.current?.focus();
      previousView.current = { step, protocol };
    }
  }, [step, protocol]);

  async function advance() {
    if (!canSubmit || step >= steps.length - 1) return;
    const isValid = step === 0 || await trigger(stepFields[step], { shouldFocus: true });
    if (isValid) setStep(step + 1);
  }

  async function send(customer: ProposalCustomer) {
    if (!canSubmit || pending.current) return;
    pending.current = true;
    setSubmitError("");
    try {
      submissionId.current ??= crypto.randomUUID();
      const termsVersion = selection.modality.terms_version
        ? [selection.modality.terms_version, selection.plan?.terms_version].filter(Boolean).join(":")
        : undefined;
      const response = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          motorcycleId: selection.motorcycle.id,
          kind: selection.modality.kind,
          planId: selection.plan?.id,
          submissionId: submissionId.current,
          termsVersion,
          customer,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || typeof data?.protocol !== "string") {
        setSubmitError(typeof data?.error === "string"
          ? data.error
          : "Não foi possível enviar a proposta agora. Tente novamente.");
        return;
      }
      setProtocol(data.protocol);
    } catch {
      setSubmitError("A conexão falhou. Confira sua internet e tente novamente.");
    } finally {
      pending.current = false;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    if (step === steps.length - 1) {
      void handleSubmit(send)(event);
      return;
    }
    event.preventDefault();
    void advance();
  }

  if (protocol) {
    return (
      <div className="proposal-columns">
        <section className="proposal-card proposal-success">
          <span className="proposal-card-icon"><CircleCheck size={26} aria-hidden /></span>
          <h2 ref={heading} tabIndex={-1}>Recebemos sua solicitação!</h2>
          <p>Nossa equipe realizará a análise dos seus dados e entrará em contato para dar continuidade.</p>
          <div className="proposal-protocol">
            <span>Número do protocolo</span>
            <strong>{protocol}</strong>
          </div>
          <Link href="/catalogo" className="proposal-primary">
            Voltar ao catálogo <ArrowRight size={17} aria-hidden />
          </Link>
        </section>
        <ProposalSummary {...selection} />
      </div>
    );
  }

  return (
    <div className="proposal-columns">
      <section className="proposal-card proposal-workflow" aria-labelledby="proposal-step-heading">
        <ol className="proposal-steps" aria-label="Etapas da solicitação">
          {steps.map((item, index) => (
            <li key={item.label} aria-current={index === step ? "step" : undefined} data-complete={index < step}>
              <span aria-hidden="true">{index < step ? <Check size={16} /> : index + 1}</span>
              <span>{item.label}</span>
            </li>
          ))}
        </ol>
        <form onSubmit={submit} noValidate>
          <div className="proposal-step">
            <p className="proposal-eyebrow">Etapa {step + 1} de {steps.length}</p>
            <h2 id="proposal-step-heading" ref={heading} tabIndex={-1}>{steps[step].title}</h2>

            {step === 0 && (
              <>
                <CommercialSummary {...selection} />
                {!canSubmit && (
                  <p className="proposal-notice">
                    <CircleAlert size={19} aria-hidden />
                    <span>{isDemo
                      ? "Esta é uma demonstração. O envio de propostas estará disponível após a configuração da operação."
                      : "O envio de propostas está temporariamente indisponível. Tente novamente mais tarde."}</span>
                  </p>
                )}
              </>
            )}

            {step === 1 && (
              <div className="proposal-fields">
                <Input label="Nome completo" field={register("full_name")} error={errors.full_name?.message} autoComplete="name" maxLength={150} wide />
                <Input label="CPF" field={register("cpf")} error={errors.cpf?.message} inputMode="numeric" placeholder="000.000.000-00" maxLength={14} />
                <Input label="Data de nascimento" field={register("birth_date")} error={errors.birth_date?.message} autoComplete="bday" type="date" />
                <Input label="Telefone" field={register("phone")} error={errors.phone?.message} autoComplete="tel" type="tel" placeholder="(94) 00000-0000" maxLength={24} />
                <Input label="WhatsApp" field={register("whatsapp")} error={errors.whatsapp?.message} type="tel" placeholder="(94) 00000-0000" maxLength={24} />
                <Input label="E-mail" field={register("email")} error={errors.email?.message} autoComplete="email" type="email" maxLength={254} wide />
              </div>
            )}

            {step === 2 && (
              <div className="proposal-fields">
                <Input label="CEP" field={register("postal_code")} error={errors.postal_code?.message} autoComplete="postal-code" inputMode="numeric" placeholder="00000-000" maxLength={9} />
                <Input label="Logradouro" field={register("street")} error={errors.street?.message} autoComplete="address-line1" maxLength={180} wide />
                <Input label="Número" field={register("street_number")} error={errors.street_number?.message} maxLength={30} />
                <Input label="Complemento" field={register("complement")} error={errors.complement?.message} autoComplete="address-line2" maxLength={120} optional />
                <Input label="Bairro" field={register("neighborhood")} error={errors.neighborhood?.message} autoComplete="address-level3" maxLength={120} wide />
                <Input label="Cidade" field={register("city")} error={errors.city?.message} autoComplete="address-level2" maxLength={120} />
                <div className="proposal-field">
                  <label htmlFor="proposal-state">Estado</label>
                  <select id="proposal-state" {...register("state")} autoComplete="address-level1" required aria-invalid={Boolean(errors.state)} aria-describedby={errors.state ? "error-state" : undefined}>
                    <option value="">Selecione</option>
                    {brazilianStates.map((state) => <option key={state}>{state}</option>)}
                  </select>
                  <FieldError id="error-state" message={errors.state?.message} />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="proposal-fields">
                <Input label="Profissão" field={register("profession")} error={errors.profession?.message} maxLength={120} />
                <Input label="Ocupação atual" field={register("occupation")} error={errors.occupation?.message} maxLength={120} />
                <div className="proposal-field proposal-field-wide">
                  <label htmlFor="proposal-purpose">Finalidade do uso da motocicleta</label>
                  <textarea id="proposal-purpose" {...register("purpose")} rows={3} maxLength={500} required aria-invalid={Boolean(errors.purpose)} aria-describedby={errors.purpose ? "error-purpose" : undefined} placeholder="Por exemplo, deslocamento ao trabalho" />
                  <FieldError id="error-purpose" message={errors.purpose?.message} />
                </div>
                <div className="proposal-field">
                  <label htmlFor="proposal-use_type">Tipo de uso</label>
                  <select id="proposal-use_type" {...register("use_type")} required aria-invalid={Boolean(errors.use_type)} aria-describedby={errors.use_type ? "error-use_type" : undefined}>
                    <option value="">Selecione</option>
                    <option value="personal">Particular</option>
                    <option value="professional">Profissional</option>
                  </select>
                  <FieldError id="error-use_type" message={errors.use_type?.message} />
                </div>
                {selection.modality.kind !== "sale" && (
                  <Input
                    label="Renda mensal aproximada (R$)"
                    field={register("monthly_income", {
                      setValueAs: (value) => value == null || value === "" ? null : Number(value),
                    })}
                    error={errors.monthly_income?.message}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    optional
                  />
                )}
                <Controller
                  control={control}
                  name="has_cnh_a"
                  render={({ field }) => (
                    <fieldset className="proposal-field proposal-field-wide proposal-license" aria-describedby={errors.has_cnh_a ? "error-has_cnh_a" : undefined}>
                      <legend>Você possui CNH categoria A válida?</legend>
                      <div className="proposal-options">
                        <label>
                          <input type="radio" name={field.name} ref={field.ref} checked={field.value === true} onBlur={field.onBlur} onChange={() => field.onChange(true)} aria-invalid={Boolean(errors.has_cnh_a)} />
                          Sim
                        </label>
                        <label>
                          <input type="radio" name={field.name} checked={field.value === false} onBlur={field.onBlur} onChange={() => field.onChange(false)} aria-invalid={Boolean(errors.has_cnh_a)} />
                          Não
                        </label>
                      </div>
                      <FieldError id="error-has_cnh_a" message={errors.has_cnh_a?.message} />
                    </fieldset>
                  )}
                />
              </div>
            )}

            {step === 4 && (
              <>
                <Review customer={getValues()} />
                <p className="proposal-help">A contratação depende de análise, aprovação e confirmação posterior.</p>
                <label className="proposal-consent">
                  <input type="checkbox" {...register("privacy_accepted")} required aria-invalid={Boolean(errors.privacy_accepted)} aria-describedby={errors.privacy_accepted ? "error-privacy_accepted" : undefined} />
                  <span>Li e estou ciente da <Link href="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</Link>.</span>
                </label>
                <FieldError id="error-privacy_accepted" message={errors.privacy_accepted?.message} />
                <label className="proposal-consent">
                  <input type="checkbox" {...register("contact_authorized")} required aria-invalid={Boolean(errors.contact_authorized)} aria-describedby={errors.contact_authorized ? "error-contact_authorized" : undefined} />
                  <span>Autorizo o contato por telefone, WhatsApp ou e-mail para tratar desta solicitação.</span>
                </label>
                <FieldError id="error-contact_authorized" message={errors.contact_authorized?.message} />
                {submitError && <p className="proposal-notice proposal-notice-error" role="alert"><CircleAlert size={18} aria-hidden />{submitError}</p>}
              </>
            )}
          </div>

          {canSubmit && (
            <div className="proposal-actions">
              {step > 0 && (
                <button type="button" className="proposal-secondary" disabled={isSubmitting} onClick={() => { setSubmitError(""); setStep(step - 1); }}>
                  <ArrowLeft size={17} aria-hidden /> Voltar
                </button>
              )}
              <button type="submit" className="proposal-primary" disabled={isSubmitting}>
                {step < steps.length - 1
                  ? <>Continuar <ArrowRight size={17} aria-hidden /></>
                  : isSubmitting
                    ? <>Enviando <LoaderCircle className="proposal-spinner" size={17} aria-hidden /></>
                    : <>Enviar solicitação <Send size={17} aria-hidden /></>}
              </button>
            </div>
          )}
        </form>
      </section>
      <div className="proposal-aside">
        <ProposalSummary {...selection} />
        {canSubmit && (
          <p className="proposal-privacy-note"><LockKeyhole size={16} aria-hidden /> Seus dados serão usados para analisar esta proposta.</p>
        )}
      </div>
    </div>
  );
}

type InputProps = Omit<ComponentProps<"input">, "name" | "id"> & {
  label: string;
  field: UseFormRegisterReturn;
  error?: string;
  optional?: boolean;
  wide?: boolean;
};

function Input({ label, field, error, optional, wide, ...props }: InputProps) {
  const fieldId = `proposal-${field.name}`;
  const errorId = `error-${field.name}`;
  return (
    <div className={wide ? "proposal-field proposal-field-wide" : "proposal-field"}>
      <label htmlFor={fieldId}>{label}{optional && <small> Opcional</small>}</label>
      <input {...props} {...field} id={fieldId} required={!optional} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} />
      <FieldError id={errorId} message={error} />
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} className="proposal-field-error" role="alert">{message}</p> : null;
}

function Review({ customer }: { customer: ProposalCustomer }) {
  const date = customer.birth_date?.split("-").reverse().join("/");
  const sections = [
    {
      title: "Dados pessoais",
      details: [
        ["Nome completo", customer.full_name], ["CPF", customer.cpf],
        ["Data de nascimento", date], ["E-mail", customer.email],
        ["Telefone", customer.phone], ["WhatsApp", customer.whatsapp],
      ],
    },
    {
      title: "Endereço",
      details: [
        ["Logradouro", [customer.street, customer.street_number, customer.complement].filter(Boolean).join(", ")],
        ["Bairro", customer.neighborhood], ["CEP", customer.postal_code],
        ["Cidade", `${customer.city}/${customer.state}`],
      ],
    },
    {
      title: "Informações complementares",
      details: [
        ["Profissão", customer.profession], ["Ocupação atual", customer.occupation],
        ["Finalidade de uso", customer.purpose], ["Tipo de uso", customer.use_type === "personal" ? "Particular" : "Profissional"],
        ["CNH categoria A válida", customer.has_cnh_a ? "Sim" : "Não"],
        ["Renda mensal aproximada", customer.monthly_income == null ? undefined : formatMoney(customer.monthly_income)],
      ],
    },
  ];

  return (
    <div className="proposal-review">
      {sections.map(({ title, details }) => (
        <section key={title}>
          <h3>{title}</h3>
          <dl>
            {details.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
      ))}
    </div>
  );
}
