'use client';
import { emailSendFeedback } from '@/actions/email-send-feedback';
import { luuppiEmails } from '@/libs/constants/emails';
import { Dictionary, SupportedLanguage } from '@/models/locale';
import { Turnstile, TurnstileInstance } from '@marsidev/react-turnstile';
import { useRef, useState } from 'react';
import { BiErrorCircle } from 'react-icons/bi';
import FormInput from '../FormInput/FormInput';
import FormSelect from '../FormSelect/FormSelect';
import FormTextArea from '../FormTextArea/FormTextArea';
import SubmitButton from '../SubmitButton/SubmitButton';

interface FeedbackResponse {
  message: string;
  isError: boolean;
  field?: string;
}

const initialState: FeedbackResponse = {
  message: '',
  isError: false,
  field: '',
};

interface FeedbackFormProps {
  lang: SupportedLanguage;
  dictionary: Dictionary;
}

export default function FeedbackForm({ lang, dictionary }: FeedbackFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const turnstileRef = useRef<TurnstileInstance>(null);
  const [formResponse, setFormResponse] = useState(initialState);
  const [turnstileToken, setTurnstileToken] = useState('');

  const getEmail = (email: string | Record<'fi' | 'en', string>) =>
    typeof email === 'string' ? email : email[lang as 'fi' | 'en'];

  const updateFeedback = async (formData: FormData) => {
    formData.append('turnstileToken', turnstileToken);
    const response = await emailSendFeedback(lang, formData);
    setFormResponse(response);
    turnstileRef.current?.reset();
    if (!response.isError) {
      formRef.current?.reset();
    }
  };

  return (
    <form ref={formRef} action={updateFeedback} className="card card-body">
      <h2 className="mb-4 text-lg font-semibold">
        {dictionary.pages_feedback.send_feedback}
      </h2>
      {Boolean(
        formResponse.isError && formResponse.message && !formResponse.field,
      ) && (
        <div className="alert alert-error mb-4">
          <BiErrorCircle size={24} />
          {formResponse.message}
        </div>
      )}
      {Boolean(
        !formResponse.isError && formResponse.message && !formResponse.field,
      ) && (
        <div className="alert alert-success mb-4">{formResponse.message}</div>
      )}
      <FormInput
        error={formResponse.field === 'name' ? formResponse.message : ''}
        id="name"
        marginTop={false}
        placeholder={dictionary.pages_feedback.name}
        required={false}
        title={dictionary.pages_feedback.name}
      />
      <FormInput
        error={formResponse.field === 'email' ? formResponse.message : ''}
        id="email"
        marginTop={false}
        placeholder={dictionary.pages_feedback.email}
        required={false}
        title={dictionary.pages_feedback.email}
        type="email"
      />
      <FormSelect
        id="receiver"
        marginTop={false}
        options={luuppiEmails.map((email) => ({
          label:
            dictionary.roles[
              email.translation as keyof typeof dictionary.roles
            ],
          value: getEmail(email.email),
        }))}
        title={dictionary.pages_feedback.receiver}
        value={getEmail(luuppiEmails[0].email)}
        onChange={() => setFormResponse(initialState)}
      />
      <FormInput
        error={formResponse.field === 'subject' ? formResponse.message : ''}
        id="subject"
        marginTop={false}
        placeholder={dictionary.pages_feedback.subject}
        title={dictionary.pages_feedback.subject}
      />
      <FormTextArea
        error={formResponse.field === 'message' ? formResponse.message : ''}
        id="message"
        marginTop={false}
        maxLength={5000}
        placeholder={dictionary.pages_feedback.message}
        title={dictionary.pages_feedback.message}
      />
      <Turnstile
        ref={turnstileRef}
        className="mb-4"
        siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
        onSuccess={setTurnstileToken}
      />
      <div>
        <SubmitButton text={dictionary.pages_feedback.send} />
      </div>
    </form>
  );
}
