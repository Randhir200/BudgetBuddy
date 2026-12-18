import React, { useMemo, useState, useEffect } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TitleComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import {
  Avatar,
  Box,
  Chip,
  LinearProgress,
  Alert,
  Autocomplete,
  Divider,
  Grid,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { LocalizationProvider, DesktopDatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMerchantAnalysis } from '../../ReduxToolkit/slices/insightSlice';
import { AppDispatch, RootState } from '../../ReduxToolkit/store';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import TrendingUpOutlinedIcon from '@mui/icons-material/TrendingUpOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import { formatCurrency } from '../../configs/currency';

echarts.use([TitleComponent, TooltipComponent, GridComponent, LegendComponent, LineChart, CanvasRenderer]);

function getMonthRange(value: Date) {
  return {
    firstDate: new Date(value.getFullYear(), value.getMonth(), 1),
    lastDate: new Date(value.getFullYear(), value.getMonth() + 1, 0),
  };
}

interface MerchantAnalysisProps {
  topMerchants?: any[];
  allTimeMerchants?: any[];
}

const MerchantAnalysis: React.FC<MerchantAnalysisProps> = ({ topMerchants = [], allTimeMerchants = [] }) => {
  const [tabValue, setTabValue] = useState<0 | 1>(0);
  const [selectedMerchant, setSelectedMerchant] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const dispatch: AppDispatch = useDispatch();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const { merchantAnalysis, merchantAnalysisLoading, merchantAnalysisError } = useSelector((state: RootState) => state.insightReducer);
  const userId = localStorage.getItem('userId');
  const dateRange = useMemo(() => getMonthRange(selectedMonth), [selectedMonth]);

  const currentMonthMerchantList = useMemo(() => {
    return topMerchants?.map((m: any) => m.merchant).filter(Boolean) || [];
  }, [topMerchants]);

  const allTimeMerchantList = useMemo(() => {
    return allTimeMerchants?.map((m: any) => m.merchant).filter(Boolean) || [];
  }, [allTimeMerchants]);

  const merchantList = tabValue === 1 ? allTimeMerchantList : currentMonthMerchantList;
  const hasAnyMerchant = currentMonthMerchantList.length > 0 || allTimeMerchantList.length > 0;

  useEffect(() => {
    if (!merchantList.length) {
      setSelectedMerchant('');
      return;
    }

    setSelectedMerchant((current) => merchantList.includes(current) ? current : merchantList[0]);
  }, [merchantList]);

  useEffect(() => {
    if (!selectedMerchant || !userId) return;
    dispatch(fetchMerchantAnalysis({ userId, merchant: selectedMerchant, dateRange, allTime: tabValue === 1 }));
  }, [selectedMerchant, dateRange, tabValue, dispatch, userId]);

  const chartOptions = useMemo(() => {
    const data = merchantAnalysis?.monthlyTrend || [];
    if (!data.length) return {};

    return {
      backgroundColor: 'transparent',
      animationDuration: 500,
      tooltip: {
        trigger: 'axis',
        backgroundColor: theme.palette.background.paper,
        borderColor: theme.palette.divider,
        textStyle: { color: theme.palette.text.primary },
        valueFormatter: (value: number) => formatCurrency(value),
      },
      grid: {
        left: isMobile ? 52 : 64,
        right: 16,
        top: 24,
        bottom: 32,
        containLabel: false,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.map((d: any) => {
          const [year, month] = d.month.split('-');
          return new Date(Number(year), Number(month) - 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        }),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: theme.palette.divider } },
        axisLabel: { color: theme.palette.text.secondary, margin: 12 },
      },
      yAxis: {
        type: 'value',
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: theme.palette.text.secondary,
          formatter: (value: number) => value >= 1000 ? `${formatCurrency(Math.round(value / 1000))}k` : formatCurrency(value),
        },
        splitLine: { lineStyle: { color: theme.palette.divider, type: 'dashed' } },
      },
      series: [{
        name: 'Spend',
        type: 'line',
        data: data.map((d: any) => d.amount),
        smooth: 0.35,
        symbol: 'circle',
        symbolSize: 8,
        showSymbol: data.length < 8,
        lineStyle: { width: 3, color: theme.palette.primary.main },
        itemStyle: { color: theme.palette.primary.main, borderWidth: 2, borderColor: theme.palette.background.paper },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: theme.palette.mode === 'dark' ? 'rgba(129, 140, 248, 0.30)' : 'rgba(79, 70, 229, 0.22)' },
            { offset: 1, color: theme.palette.mode === 'dark' ? 'rgba(129, 140, 248, 0.02)' : 'rgba(79, 70, 229, 0.01)' },
          ]),
        },
      }],
    };
  }, [merchantAnalysis, theme, isMobile]);

  if (!hasAnyMerchant) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, sm: 4 },
          borderRadius: '15px',
          border: '1px solid',
          borderColor: 'divider',
          textAlign: 'center',
        }}
      >
        <Avatar sx={{ mx: 'auto', mb: 1.5, bgcolor: 'primary.main', width: 48, height: 48 }}>
          <StorefrontOutlinedIcon />
        </Avatar>
        <Typography sx={{ fontWeight: 800 }}>No merchant data yet</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Expenses with merchant information will appear here.
        </Typography>
      </Paper>
    );
  }

  const selectedTotal = tabValue === 0 ? merchantAnalysis?.monthlyTotal : merchantAnalysis?.allTimeTotal;
  const selectedCount = tabValue === 0 ? merchantAnalysis?.monthlyCount : merchantAnalysis?.allTimeCount;
  const averageTransaction = (Number(selectedTotal) || 0) / (Number(selectedCount) || 1);
  const categoryMax = Math.max(...(merchantAnalysis?.categories?.map((category: any) => Number(category.amount) || 0) || [0]), 1);

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.5, sm: 2.5 },
        borderRadius: '15px',
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
        background: (theme) => theme.palette.mode === 'dark'
          ? 'linear-gradient(145deg, rgba(30,41,59,.72), rgba(15,23,42,.92))'
          : 'linear-gradient(145deg, #ffffff 0%, #f8fafc 100%)',
      }}
    >
      <Stack spacing={2.5}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr auto' },
            gap: 2,
            alignItems: 'center',
          }}
        >
          <Box>
            <Typography variant="overline" color="primary" sx={{ fontWeight: 800, letterSpacing: 1.2 }}>
              Spending intelligence
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 850, letterSpacing: -0.4 }}>
              Merchant analysis
            </Typography>
          </Box>

          <Tabs
            value={tabValue}
            onChange={(_, value) => setTabValue(value)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              minHeight: 40,
              p: 0.5,
              borderRadius: '10px',
              bgcolor: 'action.hover',
              '& .MuiTabs-indicator': { display: 'none' },
              '& .MuiTab-root': {
                minHeight: 32,
                px: 2,
                borderRadius: '3px',
                textTransform: 'none',
                fontWeight: 700,
              },
              '& .Mui-selected': {
                bgcolor: 'background.paper',
                color: 'text.primary',
                boxShadow: '0 1px 4px rgba(15,23,42,.12)',
              },
            }}
          >
            <Tab label="This month" value={0} disableRipple />
            <Tab label="All time" value={1} disableRipple />
          </Tabs>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(220px, 1fr) 220px' },
            gap: 1.5,
          }}
        >
          <Autocomplete
            size="small"
            options={merchantList}
            value={selectedMerchant || null}
            onChange={(_, value) => setSelectedMerchant(value || '')}
            popupIcon={<SearchOutlinedIcon fontSize="small" />}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Merchant"
                placeholder="Search merchant"
                InputProps={{
                  ...params.InputProps,
                  startAdornment: (
                    <Box sx={{ mr: 0.5, ml: 0.25, display: 'flex', color: 'text.secondary' }}>
                      <StorefrontOutlinedIcon fontSize="small" />
                    </Box>
                  ),
                }}
              />
            )}
          />

          {tabValue === 0 && (
            <LocalizationProvider dateAdapter={AdapterDateFns}>
              <DesktopDatePicker
                views={['year', 'month']}
                openTo="month"
                label="Month"
                value={selectedMonth}
                onChange={(value) => value && setSelectedMonth(value)}
                slotProps={{
                  textField: {
                    size: 'small',
                    fullWidth: true,
                    InputProps: {
                      startAdornment: <CalendarMonthOutlinedIcon sx={{ mr: 1, color: 'text.secondary' }} fontSize="small" />,
                    },
                  },
                }}
              />
            </LocalizationProvider>
          )}
        </Box>

        {merchantAnalysisLoading && <LinearProgress sx={{ borderRadius: 99 }} />}
        {merchantAnalysisError && <Alert severity="error">{merchantAnalysisError}</Alert>}

        {selectedMerchant && merchantAnalysis && (
          <>
            <Grid container spacing={0} sx={{
              width: '100%',
              minWidth: 0,
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' },
              gap: { xs: 1.25, sm: 1.5 },
              '& > .MuiGrid-item': { width: 'auto', maxWidth: 'none', flexBasis: 'auto', p: 0 },
            }}>
              {[
                {
                  label: tabValue === 0 ? 'This month' : 'All-time spend',
                  value: formatCurrency(selectedTotal),
                  icon: <TrendingUpOutlinedIcon />,
                  color: '#2563eb',
                  bg: 'rgba(37,99,235,.10)',
                },
                {
                  label: 'Transactions',
                  value: String(selectedCount || 0),
                  icon: <ReceiptLongOutlinedIcon />,
                  color: '#7c3aed',
                  bg: 'rgba(124,58,237,.10)',
                },
                {
                  label: 'Average spend',
                  value: formatCurrency(averageTransaction),
                  icon: <StorefrontOutlinedIcon />,
                  color: '#059669',
                  bg: 'rgba(5,150,105,.10)',
                },
              ].map((metric) => (
                <Grid item xs={12} sm={4} key={metric.label} sx={{ display: 'flex', minWidth: 0 }}>
                  <Paper elevation={0} sx={{ height: '100%', width: '100%', minWidth: 0, p: 1.75, borderRadius: '15px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                      <Avatar variant="rounded" sx={{ width: 38, height: 38, bgcolor: metric.bg, color: metric.color }}>
                        {metric.icon}
                      </Avatar>
                      <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'right' }}>
                        {metric.label}
                      </Typography>
                    </Box>
                    <Typography variant="h5" sx={{ mt: 1.5, fontWeight: 850, letterSpacing: -0.5 }}>
                      {metric.value}
                    </Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            <Grid container spacing={0} sx={{
              width: '100%',
              minWidth: 0,
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 1fr)' },
              gap: { xs: 1.25, sm: 1.5 },
              '& > .MuiGrid-item': { width: 'auto', maxWidth: 'none', flexBasis: 'auto', p: 0 },
            }}>
              <Grid item xs={12} lg={8} sx={{ display: 'flex', minWidth: 0 }}>
                <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 2 }, width: '100%', minWidth: 0, height: '100%', borderRadius: '15px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 800 }}>Spend trend</Typography>
                      <Typography variant="caption" color="text.secondary">Monthly spending history</Typography>
                    </Box>
                    <Chip label={selectedMerchant} size="small" variant="outlined" sx={{ maxWidth: { xs: 130, sm: 220 } }} />
                  </Box>
                  {merchantAnalysis.monthlyTrend?.length > 0 ? (
                    <ReactEChartsCore echarts={echarts} option={chartOptions} style={{ width: '100%', height: isMobile ? 220 : 280 }} />
                  ) : (
                    <Box sx={{ height: isMobile ? 220 : 280, display: 'grid', placeItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">No trend data available</Typography>
                    </Box>
                  )}
                </Paper>
              </Grid>

              <Grid item xs={12} lg={4} sx={{ display: 'flex', minWidth: 0 }}>
                <Paper elevation={0} sx={{ p: 2, width: '100%', minWidth: 0, height: '100%', borderRadius: '15px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                    <CategoryOutlinedIcon fontSize="small" color="primary" />
                    <Typography sx={{ fontWeight: 800 }}>Top categories</Typography>
                  </Box>
                  {merchantAnalysis.categories?.length > 0 ? (
                    <Stack spacing={1.5}>
                      {merchantAnalysis.categories.slice(0, 5).map((category: any) => (
                        <Box key={category.category || category.name}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                                {category.category || category.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {category.count} transaction{category.count !== 1 ? 's' : ''}
                              </Typography>
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                              {formatCurrency(category.amount)}
                            </Typography>
                          </Box>
                          <Box sx={{ height: 6, borderRadius: 99, bgcolor: 'action.hover', overflow: 'hidden' }}>
                            <Box sx={{ height: '100%', width: `${Math.max(8, (Number(category.amount) / categoryMax) * 100)}%`, borderRadius: 99, bgcolor: 'primary.main' }} />
                          </Box>
                        </Box>
                      ))}
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary">No category data</Typography>
                  )}
                </Paper>
              </Grid>
            </Grid>

            <Paper elevation={0} sx={{ borderRadius: '15px', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', overflow: 'hidden' }}>
              <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Box>
                  <Typography sx={{ fontWeight: 800 }}>Recent transactions</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {merchantAnalysis.transactions?.length || 0} matching transaction{merchantAnalysis.transactions?.length === 1 ? '' : 's'}
                  </Typography>
                </Box>
              </Box>
              <Divider />
              <Stack sx={{ maxHeight: 340, overflowY: 'auto' }} divider={<Divider flexItem />}>
                {merchantAnalysis.transactions?.length ? merchantAnalysis.transactions.map((transaction: any) => (
                  <Box
                    key={transaction.id}
                    sx={{
                      px: 2,
                      py: 1.25,
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr auto', sm: '1fr 180px auto' },
                      gap: 1.5,
                      alignItems: 'center',
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 800 }} noWrap>
                        {transaction.item || transaction.category || 'Expense'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(transaction.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {' · '}
                        {new Date(transaction.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Box>
                    <Chip
                      label={transaction.category || 'Others'}
                      size="small"
                      variant="outlined"
                      sx={{ display: { xs: 'none', sm: 'flex' }, justifySelf: 'start', maxWidth: 170 }}
                    />
                    <Tooltip title="Transaction amount">
                      <Typography sx={{ fontWeight: 850, color: 'error.main', whiteSpace: 'nowrap', justifySelf: 'end' }}>
                        -{formatCurrency(transaction.amount)}
                      </Typography>
                    </Tooltip>
                  </Box>
                )) : (
                  <Box sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">No matching transactions</Typography>
                  </Box>
                )}
              </Stack>
            </Paper>
          </>
        )}
      </Stack>
    </Paper>
  );
};

export default MerchantAnalysis;
