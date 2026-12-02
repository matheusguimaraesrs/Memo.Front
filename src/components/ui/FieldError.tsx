interface FieldErrorProps {
  id: string;
  messages: string[];
}

export default function FieldError({ id, messages }: FieldErrorProps) {
  if (messages.length === 0) return null;

  return (
    <div id={id} role="alert" className="space-y-1">
      {messages.map((message, index) => (
        <p key={`${id}-${index}`} className="text-sm text-red-600">
          {message}
        </p>
      ))}
    </div>
  );
}
