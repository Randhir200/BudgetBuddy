import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Collapse, Grid, Paper, Stack, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import { useDispatch, useSelector } from 'react-redux';
import { enqueueSnackbar } from 'notistack';
import { apiClient } from '../configs/apiClient';
import { fetchIncome } from '../ReduxToolkit/slices/incomeSlice';
import { AppDispatch, RootState } from '../ReduxToolkit/store';
import { formatCurrency, getCurrencySymbol } from '../configs/currency';

const initialForm = { type: '', category: '', amount: '', dateRecieved: new Date().toISOString().slice(0, 10), description: '' };

const Income: React.FC = () => {
  const [form, setForm] = useState(initialForm);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const dispatch: AppDispatch = useDispatch();
  const { incomeData = [], loading, error } = useSelector((state: RootState) => state.incomeReducer);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const userId = localStorage.getItem('userId') || '';

  useEffect(() => {
    if (userId) dispatch(fetchIncome(userId));
  }, [dispatch, userId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSubmitError('');
    try {
      await apiClient.post('/income/create', { ...form, amount: Number(form.amount), userId });
      await dispatch(fetchIncome(userId));
      setForm(initialForm);
      setFormOpen(false);
      enqueueSnackbar('Income added successfully', { variant: 'success' });
    } catch (requestError: any) {
      const message = requestError?.response?.data?.error || requestError?.response?.data?.message || 'Could not save income. Please try again.';
      setSubmitError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 1200, mx: 'auto', px: { xs: 0, sm: 1 }, py: { xs: 0.5, sm: 1 }, minWidth: 0 }}>
      <Stack spacing={{ xs: 1.5, sm: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' } }}>
          <Box>
            <Typography variant={isMobile ? 'h5' : 'h4'} sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>Income</Typography>
            <Typography variant="body2" color="text.secondary">Track the money coming in and keep your records together.</Typography>
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setSubmitError(''); setFormOpen((current) => !current); }} fullWidth={isMobile}>
            {formOpen ? 'Close form' : 'Add income'}
          </Button>
        </Box>

        <Collapse in={formOpen} unmountOnExit>
          <Paper component="form" onSubmit={handleSubmit} elevation={0} sx={{ p: { xs: 1.75, sm: 2.5 }, border: '1px solid', borderColor: 'divider', borderRadius: '15px', bgcolor: 'background.paper' }}>
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 750 }}>Add an income record</Typography>
                <Typography variant="body2" color="text.secondary">Enter the source, category, amount, and date.</Typography>
              </Box>
              {submitError && <Alert severity="error">{submitError}</Alert>}
              <Grid container spacing={1.5}>
                <Grid item xs={12} sm={6}><TextField label="Income source" placeholder="e.g. Salary" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} required fullWidth /></Grid>
                <Grid item xs={12} sm={6}><TextField label="Category" placeholder="e.g. Employment" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required fullWidth /></Grid>
                <Grid item xs={12} sm={6}><TextField label="Amount" type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required fullWidth inputProps={{ min: 0, step: '0.01' }} InputProps={{ startAdornment: <Typography color="text.secondary" sx={{ mr: 1 }}>{getCurrencySymbol()}</Typography> }} /></Grid>
                <Grid item xs={12} sm={6}><TextField label="Date received" type="date" value={form.dateRecieved} onChange={(event) => setForm({ ...form, dateRecieved: event.target.value })} required fullWidth InputLabelProps={{ shrink: true }} /></Grid>
                <Grid item xs={12}><TextField label="Note (optional)" placeholder="Add a short note" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} fullWidth multiline minRows={2} /></Grid>
              </Grid>
              <Stack direction="row" justifyContent="flex-end" spacing={1}>
                <Button variant="text" color="inherit" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</Button>
                <Button type="submit" variant="contained" disabled={saving} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}>{saving ? 'Saving…' : 'Save income'}</Button>
              </Stack>
            </Stack>
          </Paper>
        </Collapse>

        <Paper elevation={0} sx={{ p: { xs: 1.75, sm: 2.5 }, border: '1px solid', borderColor: 'divider', borderRadius: '15px', overflow: 'hidden' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 1.75 }}>
            <Box><Typography variant="h6" sx={{ fontWeight: 750 }}>Income history</Typography><Typography variant="body2" color="text.secondary">{incomeData.length} {incomeData.length === 1 ? 'record' : 'records'}</Typography></Box>
            <AccountBalanceWalletOutlinedIcon color="primary" />
          </Stack>
          {loading ? <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}><CircularProgress size={28} /></Box>
            : error ? <Alert severity="error">{error}</Alert>
              : incomeData.length ? <Stack spacing={1}>
                {incomeData.map((record: any) => (
                  <Box key={record._id} sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', sm: 'minmax(0, 1fr) auto auto' }, alignItems: 'center', gap: { xs: 0.75, sm: 2 }, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700 }} noWrap>{record.type || 'Income'}</Typography>
                      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.25, minWidth: 0 }}>
                        <Chip size="small" label={record.category || 'Other'} variant="outlined" />
                        <Typography variant="caption" color="text.secondary" noWrap>{new Date(record.dateRecieved || record.createdAt).toLocaleDateString()}</Typography>
                      </Stack>
                    </Box>
                    <Typography sx={{ fontWeight: 800, color: 'success.main', whiteSpace: 'nowrap' }}>{formatCurrency(record.amount, undefined, undefined, 2)}</Typography>
                    {record.description && <Typography variant="body2" color="text.secondary" sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>{record.description}</Typography>}
                  </Box>
                ))}
              </Stack> : <Box sx={{ py: { xs: 3, sm: 5 }, textAlign: 'center' }}>
                <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 36, color: 'text.disabled', mb: 1 }} />
                <Typography sx={{ fontWeight: 700 }}>No income records yet</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Add an income record to start your history.</Typography>
              </Box>}
        </Paper>
      </Stack>
    </Box>
  );
};

export default Income;
