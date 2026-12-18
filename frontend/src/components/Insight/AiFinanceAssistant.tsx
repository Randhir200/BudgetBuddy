import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Divider, FormControl, InputAdornment, InputLabel, LinearProgress, MenuItem, Paper, Select, Stack, TextField, Typography } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SearchIcon from '@mui/icons-material/Search';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { apiClient } from '../../configs/apiClient';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../ReduxToolkit/store';
import { fetchExpenseType } from '../../ReduxToolkit/slices/expenseTypeSlice';
import { fetchInsightDashboard } from '../../ReduxToolkit/slices/insightSlice';
import { currencyCode, currencyLocale, formatCurrency as formatConfiguredCurrency, getCurrencySymbol } from '../../configs/currency';

interface AiFinanceAssistantProps { dateRange: { firstDate: Date; lastDate: Date }; }
type Action = 'summary' | 'year-summary' | 'ask' | 'anomalies' | 'budget' | 'search' | 'receipt';

const formatCurrency = (value: number, currency = currencyCode, locale = currencyLocale) => formatConfiguredCurrency(value, currency, locale, 2);

const AiFinanceAssistant: React.FC<AiFinanceAssistantProps> = ({ dateRange }) => {
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [currencySettings, setCurrencySettings] = useState({ currency: currencyCode, locale: currencyLocale });
  const [usage, setUsage] = useState<{ used: number; limit: number; remaining: number; resetAt: string; resetTimezone: string } | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [result, setResult] = useState<any>(null);
  const [question, setQuestion] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [receiptDraft, setReceiptDraft] = useState<any>(null);
  const [savingReceipt, setSavingReceipt] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const dispatch: AppDispatch = useDispatch();
  const { expenseTypes } = useSelector((state: RootState) => state.expenseTypeReducer);
  const selectedExpenseType = expenseTypes.find((item: any) => item.type === receiptDraft?.type);
  const availableReceiptCategories = (selectedExpenseType?.categories || []).filter((item: any) => item.isActive !== false);

  useEffect(() => {
    apiClient.get('/ai/status').then((response) => {
      const status = response.data?.data;
      setAiAvailable(Boolean(status?.enabled));
      setUsage(status?.usage || null);
      if (status?.currency) setCurrencySettings({ currency: status.currency, locale: status.currencyLocale || currencyLocale });
    }).catch(() => setAiAvailable(false));
    if (!expenseTypes.length) dispatch(fetchExpenseType(localStorage.getItem('userId')));
  }, [dispatch, expenseTypes.length]);

  const refreshUsage = async () => {
    try {
      const response = await apiClient.get('/ai/status');
      setUsage(response.data?.data?.usage || null);
    } catch { /* Keep the last known usage if status refresh is temporarily unavailable. */ }
  };

  const request = async (nextAction: Action, extra: Record<string, unknown> = {}) => {
    setLoading(true);
    setError('');
    setAction(nextAction);
    setResult(null);
    try {
      const response = await apiClient.post('/ai/run', {
        action: nextAction,
        firstDate: dateRange.firstDate.toISOString(),
        lastDate: dateRange.lastDate.toISOString(),
        ...extra,
      });
      setResult(response.data?.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message || 'Could not complete this request.');
    } finally {
      setLoading(false);
      void refreshUsage();
    }
  };

  const scanReceipt = async (file?: File) => {
    if (!file) return;
    setLoading(true);
    setAction('receipt');
    setError('');
    setResult(null);
    try {
      const imageData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to read image.'));
        reader.onerror = () => reject(new Error('Unable to read image.'));
        reader.readAsDataURL(file);
      });
      const response = await apiClient.post('/ai/run', { action: 'receipt', imageData, mimeType: file.type });
      setResult(response.data?.data);
      const receipt = response.data?.data?.receipt;
      setReceiptDraft(receipt ? { ...receipt, type: '', category: '', item: receipt.description || receipt.merchant || '' } : null);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message || requestError?.message || 'Could not scan receipt.');
    } finally {
      setLoading(false);
      void refreshUsage();
    }
  };

  const saveReceiptExpense = async () => {
    if (!receiptDraft?.type || !receiptDraft?.category || !receiptDraft?.item || !Number.isFinite(Number(receiptDraft?.amount))) return;
    setSavingReceipt(true);
    setError('');
    try {
      const userId = localStorage.getItem('userId') || '';
      await apiClient.post('/expense/create', {
        type: receiptDraft.type,
        category: receiptDraft.category,
        item: receiptDraft.item,
        merchant: receiptDraft.merchant,
        price: Number(receiptDraft.amount),
        currency: currencySettings.currency,
        createdAt: receiptDraft.date || new Date().toISOString(),
        userId,
      });
      await dispatch(fetchInsightDashboard({ userId, dateRange }));
      setReceiptDraft(null);
      setResult(null);
      setAction(null);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message || 'Could not save this expense.');
    } finally {
      setSavingReceipt(false);
    }
  };

  return (
    <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 2.5 }, border: '1px solid', borderColor: 'divider', borderRadius: '15px', minWidth: 0, overflow: 'hidden' }}>
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}>
          <Box sx={{ display: 'grid', placeItems: 'center', width: 40, height: 40, flexShrink: 0, borderRadius: 2, color: 'primary.main', bgcolor: 'action.selected' }}><AutoAwesomeIcon /></Box>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>AI money assistant</Typography>
            <Typography variant="body2" color="text.secondary">Ask about your spending, find unusual changes, or scan a receipt. Nothing is changed without your review.</Typography>
          </Box>
          {aiAvailable && <Chip size="small" color="success" label="Ready" />}
        </Box>

        {aiAvailable === false && <Alert severity="info">AI answers need an API key configured on the server. Local budget guidance and unusual-spending checks are still available.</Alert>}
        {error && <Alert severity="error">{error}</Alert>}
        {usage && <Box sx={{ p: 1.25, borderRadius: 2, bgcolor: 'action.hover' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.75 }}>
            <Typography variant="body2" fontWeight={700}>Daily AI usage</Typography>
            <Typography variant="body2" color="text.secondary">{usage.used} of {usage.limit} requests · {usage.remaining} left</Typography>
          </Box>
          <LinearProgress variant="determinate" value={usage.limit ? Math.min(100, usage.used / usage.limit * 100) : 0} color={usage.remaining === 0 ? 'warning' : 'primary'} sx={{ height: 6, borderRadius: 4 }} />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>Resets {new Date(usage.resetAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: usage.resetTimezone })} UTC. Cached answers and local checks do not use a request.</Typography>
        </Box>}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1 }}>
          <Button variant="outlined" onClick={() => request('summary')} disabled={loading || !aiAvailable} startIcon={<AutoAwesomeIcon />}>Monthly summary</Button>
          <Button variant="outlined" onClick={() => request('year-summary', { year: selectedYear })} disabled={loading || !aiAvailable} startIcon={<AutoAwesomeIcon />}>Yearly summary</Button>
          <Button variant="outlined" onClick={() => request('anomalies')} disabled={loading}>Unusual spending</Button>
          <Button variant="outlined" onClick={() => request('budget')} disabled={loading}>Budget ideas</Button>
          <Button variant="outlined" component="label" startIcon={<ReceiptLongIcon />} disabled={loading || !aiAvailable}>
            Scan receipt
            <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { void scanReceipt(event.target.files?.[0]); event.target.value = ''; }} />
          </Button>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(180px, 240px) 1fr' }, gap: 1, alignItems: 'center' }}>
          <TextField size="small" select label="Summary year" value={selectedYear} onChange={(event) => setSelectedYear(Number(event.target.value))}>
            {Array.from({ length: Math.min(new Date().getFullYear() - 2000 + 1, 8) }, (_, index) => new Date().getFullYear() - index).map((year) => <MenuItem key={year} value={year}>{year}</MenuItem>)}
          </TextField>
          <Typography variant="caption" color="text.secondary">The current year shows year-to-date totals.</Typography>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) auto' }, gap: 1 }}>
          <TextField size="small" label="Ask about this month" placeholder="How much did I spend on food?" value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && question.trim()) void request('ask', { question }); }} fullWidth />
          <Button variant="contained" onClick={() => request('ask', { question })} disabled={loading || !aiAvailable || !question.trim()}>Ask</Button>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) auto' }, gap: 1 }}>
          <TextField size="small" label="Search transactions in plain language" placeholder={`Coffee over ${getCurrencySymbol(currencySettings.currency, currencySettings.locale)}300 last month`} value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && searchQuery.trim()) void request('search', { query: searchQuery }); }} fullWidth />
          <Button variant="outlined" onClick={() => request('search', { query: searchQuery })} disabled={loading || !aiAvailable || !searchQuery.trim()} startIcon={<SearchIcon />}>Search</Button>
        </Box>

        {loading && <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><CircularProgress size={18} /><Typography variant="body2" color="text.secondary">Working on it…</Typography></Box>}
        {result && <>
          <Divider />
          {(action === 'summary' || action === 'year-summary') && <Stack spacing={1}>
            <Typography sx={{ fontWeight: 750 }}>{result.headline || result.period}</Typography>
            <Typography variant="body2">{result.summary}</Typography>
            {result.observations?.map((item: string, index: number) => <Typography key={index} variant="body2" color="text.secondary">• {item}</Typography>)}
          </Stack>}
          {action === 'ask' && <Typography variant="body2">{result.answer}</Typography>}
          {action === 'anomalies' && (result.anomalies?.length ? <Stack spacing={1}>{result.anomalies.map((item: any) => <Alert key={item.category} severity="warning">{item.category}: {formatCurrency(item.currentAmount, currencySettings.currency, currencySettings.locale)} this month, versus a 3-month average of {formatCurrency(item.previousMonthlyAverage, currencySettings.currency, currencySettings.locale)} ({item.changePercent}% higher).</Alert>)}</Stack> : <Typography variant="body2" color="text.secondary">No unusually high categories found against the previous three months.</Typography>)}
          {action === 'budget' && <Stack spacing={0.75}>
            <Typography variant="body2" color="text.secondary">{result.method}</Typography>
            {result.guidance?.map((item: any) => <Box key={item.category} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}><Typography variant="body2">{item.category}</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>{formatCurrency(item.suggestedMonthlyLimit, currencySettings.currency, currencySettings.locale)} / month</Typography></Box>)}
          </Stack>}
          {action === 'search' && <Stack spacing={0.75}>
            <Typography variant="body2" color="text.secondary">{result.count} matching transaction{result.count === 1 ? '' : 's'}</Typography>
            {result.results?.map((item: any) => <Box key={item._id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, py: 0.75, borderTop: '1px solid', borderColor: 'divider' }}><Box sx={{ minWidth: 0 }}><Typography variant="body2" fontWeight={700} noWrap>{item.merchant || item.item}</Typography><Typography variant="caption" color="text.secondary">{item.category} · {new Date(item.createdAt).toLocaleDateString()}</Typography></Box><Typography variant="body2" fontWeight={750} whiteSpace="nowrap">{formatCurrency(item.price, currencySettings.currency, currencySettings.locale)}</Typography></Box>)}
          </Stack>}
          {action === 'receipt' && receiptDraft && <Stack spacing={1.5}>
            <Box>
              <Typography sx={{ fontWeight: 750 }}>Review receipt before saving</Typography>
              <Typography variant="caption" color="text.secondary">Check every field; AI extraction can be inaccurate.</Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>
              <TextField size="small" label="Merchant" value={receiptDraft.merchant} onChange={(event) => setReceiptDraft({ ...receiptDraft, merchant: event.target.value })} fullWidth />
              <TextField size="small" label="Item / description" value={receiptDraft.item} onChange={(event) => setReceiptDraft({ ...receiptDraft, item: event.target.value })} required fullWidth />
              <TextField size="small" label="Amount" type="number" value={receiptDraft.amount ?? ''} onChange={(event) => setReceiptDraft({ ...receiptDraft, amount: event.target.value })} inputProps={{ min: 0, step: '0.01' }} InputProps={{ startAdornment: <InputAdornment position="start">{getCurrencySymbol(currencySettings.currency, currencySettings.locale)}</InputAdornment> }} fullWidth />
              <TextField size="small" label="Date" type="date" value={receiptDraft.date || ''} onChange={(event) => setReceiptDraft({ ...receiptDraft, date: event.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
              <FormControl size="small" fullWidth>
                <InputLabel id="receipt-type-label">Expense type</InputLabel>
                <Select labelId="receipt-type-label" label="Expense type" value={receiptDraft.type} onChange={(event) => setReceiptDraft({ ...receiptDraft, type: event.target.value, category: '' })}>
                  {expenseTypes.map((item: any) => <MenuItem key={item._id} value={item.type}>{item.type}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth disabled={!receiptDraft.type}>
                <InputLabel id="receipt-category-label">Category</InputLabel>
                <Select labelId="receipt-category-label" label="Category" value={receiptDraft.category} onChange={(event) => setReceiptDraft({ ...receiptDraft, category: event.target.value })}>
                  {availableReceiptCategories.map((item: any) => <MenuItem key={item._id || item.name} value={item.name}>{item.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="contained" onClick={saveReceiptExpense} disabled={savingReceipt || !receiptDraft.type || !receiptDraft.category || !receiptDraft.item || !Number.isFinite(Number(receiptDraft.amount))} startIcon={savingReceipt ? <CircularProgress size={16} color="inherit" /> : undefined}>
                {savingReceipt ? 'Saving…' : 'Save expense'}
              </Button>
            </Box>
          </Stack>}
          {result.cached && <Typography variant="caption" color="text.secondary">Showing a recent cached answer to reduce AI usage.</Typography>}
        </>}
      </Stack>
    </Paper>
  );
};

export default AiFinanceAssistant;
