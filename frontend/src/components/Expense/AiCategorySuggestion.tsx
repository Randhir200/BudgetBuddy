import { useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { apiClient } from '../../configs/apiClient';

interface Suggestion { type: string; category: string; reason: string; }
interface AiCategorySuggestionProps { expenseId: string; onApply: (suggestion: Suggestion) => void; }

const AiCategorySuggestion: React.FC<AiCategorySuggestionProps> = ({ expenseId, onApply }) => {
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [error, setError] = useState('');

  const getSuggestion = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.post('/ai/run', { action: 'category', expenseId });
      setSuggestion(response.data?.data?.suggestion || null);
      if (!response.data?.data?.suggestion) setError(response.data?.data?.message || 'No valid category suggestion was returned.');
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message || 'Could not suggest a category.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ mt: 1.25, p: 1.25, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" spacing={1}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary">AI category suggestion</Typography>
          {suggestion && <Typography variant="body2" sx={{ fontWeight: 700 }}>{suggestion.type} · {suggestion.category}{suggestion.reason ? ` — ${suggestion.reason}` : ''}</Typography>}
          {error && <Alert severity="info" sx={{ mt: 0.5, py: 0 }}>{error}</Alert>}
        </Box>
        {suggestion ? <Button size="small" variant="outlined" onClick={() => onApply(suggestion)}>Use suggestion</Button> : <Button size="small" variant="text" onClick={getSuggestion} disabled={loading} startIcon={loading ? <CircularProgress size={14} /> : <AutoAwesomeIcon />}>{loading ? 'Thinking…' : 'Suggest'}</Button>}
      </Stack>
    </Box>
  );
};

export default AiCategorySuggestion;
