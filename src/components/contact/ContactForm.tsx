"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api";
import { contactSchema, type ContactFormValues } from "@/schemas/contact";
import { sendContactMessage } from "@/services/contact";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm() {
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  async function onSubmit(values: ContactFormValues) {
    try {
      await sendContactMessage(values);
      setSent(true);
      reset({
        name: "",
        email: "",
        subject: "",
        message: "",
      });
      toast.success("Message sent! Our support team will get back to you by email.");
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          let mapped = false;
          for (const detail of error.details) {
            if (
              detail.field === "name" ||
              detail.field === "email" ||
              detail.field === "subject" ||
              detail.field === "message"
            ) {
              setError(detail.field, { type: "server", message: detail.message });
              mapped = true;
            }
          }
          if (mapped) return;
        }
        if (error.status === 429) {
          toast.error("Too many messages sent. Please wait a little before trying again.");
          return;
        }
        if (error.status === 503) {
          toast.error("The contact email service is not configured yet. Please email us directly.");
          return;
        }
        toast.error(error.message);
        return;
      }
      toast.error("Could not send your message. Please try again.");
    }
  }

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
      {sent ? (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Thanks for reaching out! We&apos;ve received your message.</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="contact-name" label="Your name" required error={errors.name?.message}>
            <Input
              id="contact-name"
              autoComplete="name"
              placeholder="Your name"
              invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              {...register("name")}
            />
          </Field>
          <Field id="contact-email" label="Email address" required error={errors.email?.message}>
            <Input
              id="contact-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "contact-email-error" : undefined}
              {...register("email")}
            />
          </Field>
        </div>

        <Field id="contact-subject" label="Subject" required error={errors.subject?.message}>
          <Input
            id="contact-subject"
            placeholder="How can we help?"
            invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? "contact-subject-error" : undefined}
            {...register("subject")}
          />
        </Field>

        <Field id="contact-message" label="Message" required error={errors.message?.message}>
          <Textarea
            id="contact-message"
            rows={6}
            placeholder="Tell us a bit more…"
            invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? "contact-message-error" : undefined}
            {...register("message")}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full sm:w-auto" loading={isSubmitting}>
          {!isSubmitting ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
          {isSubmitting ? "Sending…" : "Send message"}
        </Button>
      </form>
    </div>
  );
}
