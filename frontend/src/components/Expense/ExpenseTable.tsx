import { memo, useEffect, useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import ThumbDownOffAltIcon from '@mui/icons-material/ThumbDownOffAlt';
import ThumbUpOffAltIcon from '@mui/icons-material/ThumbUpOffAlt';
import VisibilityIcon from '@mui/icons-material/Visibility';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { RootState, AppDispatch } from "../../ReduxToolkit/store";
import { useSelector, useDispatch } from 'react-redux';
import { expenseDelete, expenseUpdate, fetchExpense } from '../../ReduxToolkit/slices/expenseSlice';
import { addExpenseType, fetchExpenseType, updateExpenseType } from '../../ReduxToolkit/slices/expenseTypeSlice';
import TransactionClassificationSuggestion from './TransactionClassificationSuggestion';
import { formatCurrency, getCurrencySymbol } from '../../configs/currency';

const columns = [
  { id: 'slNo', label: 'Sl.No.' },
  { id: 'date', label: 'Date' },
  {id: 'merchant', label: 'Merchant'},
  { id: 'type', label: 'Type' },
  { id: 'category', label: 'Category' },
  { id: 'item', label: 'Item' },
  { id: 'confidence', label: 'Review' },
  { id: 'price', label: 'Price' },
  { id: 'payBack', label: 'Payback' },
  { id: 'action', label: 'Action' },
];

const emptyEditForm = {
  type: '',
  category: '',
  item: '',
  price: 0,
  // createdAt: '',
  payBack: {
    isPayback: false,
    amount: 0,
  },
};

const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'amountHigh', label: 'Highest amount' },
  { value: 'amountLow', label: 'Lowest amount' },
  { value: 'merchantAsc', label: 'Merchant A-Z' },
  { value: 'categoryAsc', label: 'Category A-Z' },
  { value: 'reviewFirst', label: 'Needs review first' },
];

// function toDateInputValue(dateString?: string) {
//   if (!dateString) return '';
//   return new Date(dateString).toISOString().slice(0, 10);
// }

function getConfidenceMeta(expense: any) {
  const confidence = Number(expense.confidence ?? 1);
  if (confidence < 0.6) {
    return {
      label: 'Need Review',
      color: 'warning' as const,
      rowSx: {
        backgroundColor: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(251, 191, 36, 0.10)' : '#FFFBEB',
        color: 'text.primary',
        '&:hover': {
          backgroundColor: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(251, 191, 36, 0.16)' : '#FEF3C7',
        },
        '& .MuiTableCell-root': {
          color: 'text.primary',
        },
      },
    };
  }
  if (confidence < 0.85) {
    return {
      label: 'Review',
      color: 'info' as const,
      rowSx: {
        backgroundColor: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(217, 119, 6, 0.12)' : '#FFF7ED',
        color: 'text.primary',
        '&:hover': {
          backgroundColor: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(217, 119, 6, 0.18)' : '#FFEDD5',
        },
        '& .MuiTableCell-root': {
          color: 'text.primary',
        },
      },
    };
  }

  return {
    label: 'Confirmed',
    color: 'success' as const,
    rowSx: {},
  };
}

function getConfidenceIcon(label: string, fontSize: 'small' | 'medium' = 'medium') {
  if (label === 'Need Review') {
    return <WarningAmberIcon color="warning" fontSize={fontSize} />;
  }
  if (label === 'Review') {
    return <VisibilityIcon color="primary" fontSize={fontSize} />;
  }

  return <CheckCircleIcon color="success" fontSize={fontSize} />;
}

function getReviewRank(expense: any) {
  const label = getConfidenceMeta(expense).label;
  if (label === 'Need Review') return 0;
  if (label === 'Review') return 1;
  return 2;
}

function toCategoryPayload(category: any) {
  return {
    name: category.name,
    description: category.description || '',
    isActive: category.isActive ?? true,
  };
}

const CustomTable = () => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [editExpense, setEditExpense] = useState<any | null>(null);
  const [deleteExpense, setDeleteExpense] = useState<any | null>(null);
  const [editForm, setEditForm] = useState(emptyEditForm);
  const [newTypeName, setNewTypeName] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const dispatch: AppDispatch = useDispatch();
  const { fetchLoading, expenses, updateLoading, deleteLoading } = useSelector((state: RootState) => state.expenseReducer);
  const { expenseTypes } = useSelector((state: RootState) => state.expenseTypeReducer);
  const isMobile = useMediaQuery('(max-width:600px)');
  const userId = localStorage.getItem('userId');

  const availableCategories = useMemo(() => {
    const selectedConfig = expenseTypes.find((item: any) => item.type === editForm.type);
    return selectedConfig ? selectedConfig.categories : [];
  }, [editForm.type, expenseTypes]);

  const filteredExpenses = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    const searchedExpenses = query
      ? expenses.filter((expense: any) => {
        const reviewLabel = getConfidenceMeta(expense).label;
        const searchable = [
          expense.merchant,
          expense.vpa,
          expense.type,
          expense.category,
          expense.item,
          expense.price,
          reviewLabel,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return searchable.includes(query);
      })
      : [...expenses];

    return searchedExpenses.sort((a: any, b: any) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'amountHigh') {
        return Number(b.price || 0) - Number(a.price || 0);
      }
      if (sortBy === 'amountLow') {
        return Number(a.price || 0) - Number(b.price || 0);
      }
      if (sortBy === 'merchantAsc') {
        return String(a.merchant || '').localeCompare(String(b.merchant || ''));
      }
      if (sortBy === 'categoryAsc') {
        return String(a.category || '').localeCompare(String(b.category || ''));
      }
      if (sortBy === 'reviewFirst') {
        return getReviewRank(a) - getReviewRank(b) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }

      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [expenses, searchText, sortBy]);

  const visibleExpenses = filteredExpenses.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const handleChangeRowsPerPage = (event: any) => {
    setRowsPerPage(+event.target.value);
    setPage(0);
  };

  const handleSearchChange = (event: any) => {
    setSearchText(event.target.value);
    setPage(0);
  };

  const handleSortChange = (event: any) => {
    setSortBy(event.target.value);
    setPage(0);
  };

  const openEditDialog = (expense: any) => {
    setEditExpense(expense);
    setNewTypeName('');
    setNewCategoryName(expense.category || '');
    setEditForm({
      type: expense.type || '',
      category: expense.category || '',
      item: expense.item || '',
      price: expense.price || 0,
      payBack: {
        isPayback: Boolean(expense.payBack?.isPayback),
        amount: expense.payBack?.amount || 0,
      },
    });
  };

  const handleEditChange = (event: any) => {
    const { name, value } = event.target;
    if (name === 'type') {
      setEditForm((prev) => ({ ...prev, type: value, category: '' }));
      setNewCategoryName('');
      return;
    }
    if (name === 'payBackAmount') {
      setEditForm((prev) => ({
        ...prev,
        payBack: { ...prev.payBack, amount: Number(value) },
      }));
      return;
    }
    if (name === 'payBackStatus') {
      setEditForm((prev) => ({
        ...prev,
        payBack: { ...prev.payBack, isPayback: value === 'true' },
      }));
      return;
    }
    setEditForm((prev) => ({ ...prev, [name]: name === 'price' ? Number(value) : value }));
  };

  const handleSaveEdit = async () => {
    if (!editExpense?._id || !editForm.type || !editForm.category) return;

    const result = await dispatch(expenseUpdate({
      id: editExpense._id,
      body: {
        ...editForm,
        item: editForm.item || editForm.category,
        payBack: {
          ...editForm.payBack,
          amount: editForm.payBack.isPayback ? editForm.payBack.amount : 0,
        },
      },
    }));

    if (expenseUpdate.fulfilled.match(result)) {
      setEditExpense(null);
    }
  };

  const handleAddType = async () => {
    const typeName = newTypeName.trim();
    if (!typeName) return;

    const fallbackCategory = newCategoryName.trim() || 'General';
    const result = await dispatch(addExpenseType({
      userId,
      type: typeName,
      categories: [{ name: fallbackCategory, description: '', isActive: true }],
    }));

    if (addExpenseType.fulfilled.match(result)) {
      setEditForm((prev) => ({ ...prev, type: typeName, category: fallbackCategory }));
      setNewTypeName('');
      setNewCategoryName('');
    }
  };

  const handleAddCategory = async () => {
    const categoryName = newCategoryName.trim();
    if (!categoryName || !editForm.type) return;

    const selectedType = expenseTypes.find((item: any) => item.type === editForm.type);
    if (!selectedType) return;

    const categoryExists = selectedType.categories.some(
      (category: any) => category.name.toLowerCase() === categoryName.toLowerCase()
    );
    if (categoryExists) {
      const existingCategory = selectedType.categories.find(
        (category: any) => category.name.toLowerCase() === categoryName.toLowerCase()
      );
      setEditForm((prev) => ({ ...prev, category: existingCategory.name }));
      setNewCategoryName('');
      return;
    }

    const result = await dispatch(updateExpenseType({
      id: selectedType._id,
      formData: {
        userId,
        type: selectedType.type,
        categories: [
          ...selectedType.categories.map(toCategoryPayload),
          { name: categoryName, description: '', isActive: true },
        ],
      },
    }));

    if (updateExpenseType.fulfilled.match(result)) {
      setEditForm((prev) => ({ ...prev, category: categoryName }));
      setNewCategoryName('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteExpense?._id) return;
    await dispatch(expenseDelete(deleteExpense._id));
    setDeleteExpense(null);
  };

  useEffect(() => {
    dispatch(fetchExpense(userId));
    dispatch(fetchExpenseType(userId));
  }, [dispatch, userId]);

  return (
    <>
      <Paper sx={{ width: '100%', overflow: 'hidden', borderRadius: '15px', border: '1px solid', borderColor: 'divider', boxShadow: '0 3px 14px rgba(15, 23, 42, 0.04)' }}>
        {fetchLoading && <LinearProgress />}
        <Box sx={{ px: 2, pt: 1.75, pb: 0.5 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 750 }}>Your transactions</Typography>
          <Typography variant="body2" color="text.secondary">{filteredExpenses.length} {filteredExpenses.length === 1 ? 'expense' : 'expenses'} · Search and sort to find a transaction</Typography>
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(220px, 1fr) 220px' },
            gap: 1,
            p: 1.5,
            alignItems: 'center',
          }}
        >
          <TextField
            value={searchText}
            onChange={handleSearchChange}
            placeholder="Search merchant, category, amount..."
            size="small"
            fullWidth
            InputProps={{
              startAdornment: <SearchIcon color="action" fontSize="small" sx={{ mr: 1 }} />,
            }}
          />
          <FormControl size="small" fullWidth>
            <InputLabel id="expense-sort-label">Sort</InputLabel>
            <Select
              labelId="expense-sort-label"
              value={sortBy}
              label="Sort"
              onChange={handleSortChange}
            >
              {sortOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
        {isMobile ? (
            <Stack spacing={1.25} sx={{ p: 1.5, pt: 0.5 }}>
            {visibleExpenses.map((expense: any) => {
              const confidenceMeta = getConfidenceMeta(expense);
              return (
                <Paper
                  key={expense._id}
                  variant="outlined"
                  sx={{
                    p: 1.25,
                    borderRadius: '15px',
                    ...confidenceMeta.rowSx,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                        {formatDate(expense.createdAt)}
                      </Typography>
                      <Typography sx={{ fontWeight: 800, fontSize: '1.15rem', overflowWrap: 'anywhere' }}>
                        {formatCurrency(expense.price || 0)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
                      <Tooltip title={confidenceMeta.label}>
                        <Box component="span" aria-label={confidenceMeta.label} sx={{ display: 'inline-flex' }}>
                          {getConfidenceIcon(confidenceMeta.label, 'small')}
                        </Box>
                      </Tooltip>
                      <IconButton aria-label="edit" size="small" onClick={() => openEditDialog(expense)}>
                        <EditIcon color="info" fontSize="small" />
                      </IconButton>
                      <IconButton aria-label="delete" size="small" onClick={() => setDeleteExpense(expense)}>
                        <DeleteIcon color="warning" fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>

                  <Typography sx={{ fontWeight: 650, mt: 0.75, overflowWrap: 'anywhere' }}>{expense.merchant || expense.item || 'Expense'}</Typography>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 0.75,
                      mt: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>Merchant</Typography>
                      <Typography sx={{ fontSize: '0.82rem', overflowWrap: 'anywhere' }}>
                        {expense.merchant || '-'}
                      </Typography>
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>Type</Typography>
                      <Typography sx={{ fontSize: '0.82rem', overflowWrap: 'anywhere' }}>
                        {expense.type || '-'}
                      </Typography>
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>Category</Typography>
                      <Typography sx={{ fontSize: '0.82rem', overflowWrap: 'anywhere' }}>
                        {expense.category || '-'}
                      </Typography>
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>Payback</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
                        {expense.payBack?.isPayback ? (
                          <ThumbUpOffAltIcon color="success" fontSize="small" />
                        ) : (
                          <ThumbDownOffAltIcon sx={{ color: 'text.disabled' }} fontSize="small" />
                        )}
                        <Typography sx={{ fontSize: '0.82rem' }}>{formatCurrency(expense.payBack?.amount || 0)}</Typography>
                      </Box>
                    </Box>
                  </Box>

                  <Box sx={{ mt: 0.75 }}>
                    <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>Item</Typography>
                    <Typography sx={{ fontSize: '0.82rem', overflowWrap: 'anywhere' }}>
                      {expense.item || '-'}
                    </Typography>
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        ) : (
          <TableContainer style={{ maxHeight: 520 }}>
            <Table
              stickyHeader
              aria-label="expense table"
              sx={{ minWidth: 1050,
                '& .MuiTableCell-root': {
                  fontSize: '0.8rem',
                  padding: '11px 12px',
                },
                '& .MuiTableHead-root .MuiTableCell-root': { bgcolor: 'background.default', color: 'text.secondary', fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em' },
              }}
            >
              <TableHead>
                <TableRow>
                  {columns.map((column) => (
                    <TableCell key={column.id} align="left">
                      {column.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleExpenses.map((expense: any, index: number) => {
                  const confidenceMeta = getConfidenceMeta(expense);
                  return (
                    <TableRow hover tabIndex={-1} key={expense._id} sx={confidenceMeta.rowSx}>
                      <TableCell>{page * rowsPerPage + index + 1}</TableCell>
                      <TableCell>{formatDate(expense.createdAt)}</TableCell>
                      <TableCell sx={{ fontWeight: 650, maxWidth: 180 }}>{expense.merchant || '—'}</TableCell>
                      <TableCell>{expense.type}</TableCell>
                      <TableCell>{expense.category}</TableCell>
                      <TableCell>{expense.item}</TableCell>
                      <TableCell>
                        <Tooltip title={confidenceMeta.label}>
                          <Box component="span" aria-label={confidenceMeta.label} sx={{ display: 'inline-flex' }}>
                            {getConfidenceIcon(confidenceMeta.label)}
                          </Box>
                        </Tooltip>
                      </TableCell>
                      <TableCell align="left" sx={{ fontWeight: 750, whiteSpace: 'nowrap' }}>{formatCurrency(expense.price || 0)}</TableCell>
                      <TableCell align="left">
                        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center" }}>
                          <IconButton sx={{ cursor: "default" }}>
                            {expense.payBack?.isPayback ? <ThumbUpOffAltIcon color="success" fontSize="medium" />
                              : <ThumbDownOffAltIcon sx={{ color: 'text.disabled' }} fontSize="medium" />}
                          </IconButton>
                          {formatCurrency(expense.payBack?.amount || 0)}
                        </Box>
                      </TableCell>
                      <TableCell align="left">
                        <IconButton aria-label="edit" size="medium" onClick={() => openEditDialog(expense)}>
                          <EditIcon color="info" fontSize="medium" />
                        </IconButton>
                        <IconButton aria-label="delete" size="medium" onClick={() => setDeleteExpense(expense)}>
                          <DeleteIcon color="warning" fontSize="medium" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              {!visibleExpenses.length && <TableBody><TableRow><TableCell colSpan={columns.length} align="center" sx={{ py: 6 }}>
                <Typography sx={{ fontWeight: 700 }}>{searchText ? 'No matching expenses' : 'No expenses yet'}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{searchText ? 'Try another search term.' : 'Add an expense or sync Gmail to see transactions here.'}</Typography>
              </TableCell></TableRow></TableBody>}
            </Table>
          </TableContainer>
        )}
        {isMobile && !visibleExpenses.length && <Box sx={{ textAlign: 'center', py: 5, px: 2 }}>
          <Typography sx={{ fontWeight: 700 }}>{searchText ? 'No matching expenses' : 'No expenses yet'}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{searchText ? 'Try another search term.' : 'Add an expense or sync Gmail to see transactions here.'}</Typography>
        </Box>}
        <TablePagination
          rowsPerPageOptions={[10, 25, 100]}
          component="div"
          count={filteredExpenses.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(_event, newPage) => setPage(newPage)}
          onRowsPerPageChange={handleChangeRowsPerPage}
          sx={{
            '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
              fontSize: isMobile ? '10px' : '14px',
            },
            '& .MuiTablePagination-input': {
              fontSize: isMobile ? '10px' : '14px',
            },
          }}
        />
      </Paper>

      <Dialog
        open={Boolean(editExpense)}
        onClose={() => setEditExpense(null)}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: '15px',
            m: { xs: 1, sm: 3 },
            overflow: 'hidden',
            maxHeight: { xs: 'calc(100vh - 16px)', sm: 'calc(100vh - 48px)' },
          },
        }}
      >
        <DialogTitle sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                Edit expense
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {editExpense?.merchant || editExpense?.item || 'Transaction details'}
                {editExpense?.createdAt ? ` · ${formatDate(editExpense.createdAt)}` : ''}
              </Typography>
            </Box>
            <IconButton aria-label="close" onClick={() => setEditExpense(null)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ px: { xs: 2, sm: 3 }, py: 2.5 }}>
          <Stack spacing={2.5}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 1.25,
                p: 1.5,
                borderRadius: '15px',
                bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.035)' : 'grey.50',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              <TextField
                label="Item or transaction description"
                name="item"
                value={editForm.item}
                onChange={handleEditChange}
                size="small"
                fullWidth
                placeholder="e.g. baby hair oil or advance for a tour"
                helperText="Describe what this expense was for to get a type and category suggestion."
              />
              <TextField
                label="Amount"
                name="price"
                type="number"
                value={editForm.price}
                onChange={handleEditChange}
                size="small"
                fullWidth
                InputProps={{
                  startAdornment: <InputAdornment position="start">{getCurrencySymbol()}</InputAdornment>,
                  inputProps: { min: 0, step: '0.01' },
                }}
              />
            </Box>

            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Classification</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Used for insights and automatic merchant learning
                  </Typography>
                </Box>
                {editExpense && (
                  <Chip
                    size="small"
                    icon={getConfidenceIcon(getConfidenceMeta(editExpense).label, 'small')}
                    label={getConfidenceMeta(editExpense).label}
                    color={getConfidenceMeta(editExpense).color}
                    variant="outlined"
                  />
                )}
              </Box>

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>
                <FormControl fullWidth size="small">
                  <InputLabel id="edit-type-label">Expense type</InputLabel>
                  <Select
                    labelId="edit-type-label"
                    name="type"
                    label="Expense type"
                    value={editForm.type}
                    onChange={handleEditChange}
                  >
                    {expenseTypes.map((item: any) => (
                      <MenuItem key={item._id} value={item.type}>{item.type}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Autocomplete
                  freeSolo
                  size="small"
                  options={availableCategories.map((category: any) => category.name)}
                  value={editForm.category || null}
                  inputValue={newCategoryName}
                  onInputChange={(_event, value, reason) => {
                    setNewCategoryName(value);
                    if (reason === 'input') {
                      setEditForm((prev) => ({ ...prev, category: value }));
                    }
                    if (reason === 'clear') {
                      setEditForm((prev) => ({ ...prev, category: '' }));
                    }
                  }}
                  onChange={(_event, value) => {
                    setEditForm((prev) => ({ ...prev, category: typeof value === 'string' ? value : '' }));
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Category"
                      placeholder="Search categories"
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" color="action" />
                            </InputAdornment>
                            {params.InputProps.startAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                  noOptionsText="No matching category"
                  clearOnBlur={false}
                />
              </Box>

              {editExpense?._id && <TransactionClassificationSuggestion
                description={editForm.item}
                amount={editForm.price}
                merchant={editExpense.merchant || ''}
                onApply={(suggestion) => {
                  setEditForm((previous) => ({ ...previous, type: suggestion.type, category: suggestion.category }));
                  setNewCategoryName(suggestion.newCategory ? suggestion.category : '');
                }}
              />}

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  mt: 1.25,
                  p: 1,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                }}
              >
                <TextField
                  label="New category"
                  value={newCategoryName}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                  size="small"
                  fullWidth
                  placeholder="Create and assign"
                />
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={handleAddCategory}
                  disabled={!newCategoryName.trim() || !editForm.type}
                  sx={{ flexShrink: 0, height: 40 }}
                >
                  Add
                </Button>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                <TextField
                  label="New expense type"
                  value={newTypeName}
                  onChange={(event) => setNewTypeName(event.target.value)}
                  size="small"
                  fullWidth
                />
                <Button
                  variant="text"
                  startIcon={<AddIcon />}
                  onClick={handleAddType}
                  disabled={!newTypeName.trim()}
                  sx={{ flexShrink: 0 }}
                >
                  Create
                </Button>
              </Box>
            </Box>

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Payback</Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  gap: 1.25,
                  alignItems: 'center',
                  p: 1.25,
                  borderRadius: '15px',
                  border: '1px solid',
                  borderColor: editForm.payBack.isPayback ? 'success.light' : 'divider',
                  bgcolor: editForm.payBack.isPayback ? 'rgba(46, 125, 50, 0.08)' : 'background.paper',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>Paid back?</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Mark if this expense was reimbursed
                    </Typography>
                  </Box>
                  <Switch
                    checked={editForm.payBack.isPayback}
                    onChange={(event) => {
                      setEditForm((prev) => ({
                        ...prev,
                        payBack: { ...prev.payBack, isPayback: event.target.checked },
                      }));
                    }}
                    inputProps={{ 'aria-label': 'Payback status' }}
                  />
                </Box>
                <TextField
                  label="Payback amount"
                  name="payBackAmount"
                  type="number"
                  value={editForm.payBack.amount}
                  onChange={handleEditChange}
                  size="small"
                  fullWidth
                  disabled={!editForm.payBack.isPayback}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">{getCurrencySymbol()}</InputAdornment>,
                    inputProps: { min: 0, max: editForm.price, step: '0.01' },
                  }}
                />
              </Box>
            </Box>
          </Stack>
        </DialogContent>

        <Divider />
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 1.5 }}>
          <Button onClick={() => setEditExpense(null)} color="inherit" sx={{ borderRadius: 2 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveEdit}
            disabled={updateLoading || !editForm.type || !editForm.category}
            sx={{ borderRadius: 2, px: 2.5, minWidth: 110 }}
          >
            {updateLoading ? 'Saving...' : 'Save changes'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteExpense)} onClose={() => setDeleteExpense(null)} fullWidth maxWidth="xs">
        <DialogTitle>Delete Expense</DialogTitle>
        <DialogContent>
          <Typography>
            Delete {formatCurrency(deleteExpense?.price || 0)} expense for {deleteExpense?.merchant || deleteExpense?.item}?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteExpense(null)}>Cancel</Button>
          <Button color="warning" variant="contained" onClick={handleConfirmDelete} disabled={deleteLoading}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default memo(CustomTable);
