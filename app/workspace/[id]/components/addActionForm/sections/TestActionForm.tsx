'use client';

interface TestActionFormProps {
  accountId: string;
}

export default function TestActionForm({ accountId }: TestActionFormProps) {
  return (
    <div className="mb-6">
      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
          Test Action Information
        </h3>
        <p className="text-xs text-blue-700 dark:text-blue-300">
          This will create a test action record linked to account <code className="font-mono bg-blue-100 dark:bg-blue-900/40 px-1 rounded">{accountId}</code>.
        </p>
        <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
          Useful for verifying the action processing pipeline end-to-end.
        </p>
      </div>
    </div>
  );
}
