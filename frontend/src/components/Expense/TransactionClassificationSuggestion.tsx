import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { apiClient } from '../../configs/apiClient';

interface Suggestion { type: string; category: string; newCategory?: boolean; reason: string; }
interface Props {
  description: string;
  amount: number | string;
  merchant?: string;
  onApply: (suggestion: Suggestion) => void;
}

const TransactionClassificationSuggestion: React.FC<Props> = ({ description, amount, merchant = '', onApply }) => {
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [error, setError] = useState('');
  const [prompt, setPrompt] = useState(description);

  useEffect(() => {
    setPrompt(description);
  }, [description]);

  useEffect(() => {
    setSuggestion(null);
    setError('');
  }, [description, amount, merchant]);

  const getSuggestion = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.post('/ai/run', {
        action: 'classify-transaction',
        description: prompt,
        amount,
        merchant,
      });
      const nextSuggestion = response.data?.data?.suggestion || null;
      setSuggestion(nextSuggestion);
      if (!nextSuggestion) setError(response.data?.data?.message || 'No matching category was found.');
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message || 'Could not suggest a classification.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'action.hover' }}>
      <Stack spacing={1.25}>
        <Box>
          <Typography variant="subtitle2" fontWeight={750}>Need help choosing a type and category?</Typography>
          <Typography variant="caption" color="text.secondary">Describe what this purchase was for. If the right category is missing, you can add the suggestion to your list.</Typography>
        </Box>
        <TextField
          size="small"
          label="What was this transaction for?"
          placeholder="e.g. baby hair oil or ₹4,200 advance for an upcoming tour"
          value={prompt}
          onChange={(event) => { setPrompt(event.target.value); setSuggestion(null); setError(''); }}
          multiline
          minRows={2}
          fullWidth
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" spacing={1.25}>
          <Box sx={{ minWidth: 0 }}>
          {suggestion && <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap' }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>{suggestion.type} · {suggestion.category}</Typography>
            {suggestion.newCategory && <Chip size="small" label="New category" color="primary" variant="outlined" />}
            {suggestion.reason && <Typography variant="body2" color="text.secondary">— {suggestion.reason}</Typography>}
          </Stack>}
          {error && <Alert severity="info" sx={{ mt: 0.75, py: 0 }}>{error}</Alert>}
          </Box>
        {suggestion
          ? <Button variant="outlined" onClick={() => onApply(suggestion)}>Use suggestion</Button>
          : <Button variant="outlined" onClick={() => void getSuggestion()} disabled={loading || prompt.trim().length < 3} startIcon={loading ? <CircularProgress size={16} /> : <AutoAwesomeIcon />}>
            {loading ? 'Thinking…' : 'Suggest type & category'}
          </Button>}
        </Stack>
      </Stack>
    </Box>
  );
};

export default TransactionClassificationSuggestion;
