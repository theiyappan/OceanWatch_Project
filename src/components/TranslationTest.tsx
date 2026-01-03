import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { translateText } from '../api/translate';

export const TranslationTest: React.FC = () => {
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const testTranslation = async () => {
    setLoading(true);
    try {
      console.log('Testing LibreTranslate API...');
      const translated = await translateText('Hello, this is a test message', 'en', 'hi');
      console.log('Translation result:', translated);
      setResult(translated);
    } catch (error) {
      console.error('Translation test failed:', error);
      setResult('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border rounded">
      <h3 className="text-lg font-bold mb-2">Translation API Test</h3>
      <Button onClick={testTranslation} disabled={loading}>
        {loading ? 'Testing...' : 'Test Translation'}
      </Button>
      {result && (
        <div className="mt-2 p-2 bg-gray-100 rounded">
          <strong>Result:</strong> {result}
        </div>
      )}
    </div>
  );
};

export default TranslationTest;
