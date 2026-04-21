import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import ViewModuleRoundedIcon from '@mui/icons-material/ViewModuleRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { WorkloadCard } from './WorkloadCard';
import type { TaskSpecialization, WorkloadPeriod, WorkloadSort, WorkloadSummaryModel } from '../../types/domain';
import { appColors, getOverloadedMetricColors, getWorkloadWeightMetricColors, workloadMetricColors } from '../../theme/theme';
import { assignmentSpecializations, getWorkloadPriority, specializationLabel } from '../../utils/specialization';

interface WorkloadOverviewProps {
  data: WorkloadSummaryModel | null;
  error: string;
  isLoading: boolean;
  period: WorkloadPeriod;
  search: string;
  sortBy: WorkloadSort;
  viewMode: 'grid' | 'list';
  customStartDate: string;
  customEndDate: string;
  onPeriodChange: (period: WorkloadPeriod) => void;
  onSearchChange: (value: string) => void;
  onSortChange: (value: WorkloadSort) => void;
  onViewModeChange: (value: 'grid' | 'list') => void;
  onCustomStartDateChange: (value: string) => void;
  onCustomEndDateChange: (value: string) => void;
}

const periodOptions: { value: WorkloadPeriod; label: string }[] = [
  { value: 'thisWeek', label: 'This Week' },
  { value: 'nextWeek', label: 'Next Week' },
  { value: 'custom', label: 'Custom Range' },
];

type WorkloadStatusFilter = 'All' | 'Available' | 'Moderate' | 'Overloaded';
type WorkloadRoleFilter = 'All' | Exclude<TaskSpecialization, 'Unknown'>;

const controlFieldSx = {
  '& .MuiInputLabel-root': {
    color: '#7a879f',
  },
  '& .MuiOutlinedInput-root': {
    minHeight: 46,
    borderRadius: '12px',
    '&:hover': {
      bgcolor: appColors.light.background.accent,
    },
    '& input::placeholder': {
      color: '#7b879c',
      opacity: 1,
    },
  },
} as const;

const filterChipStyles = {
  Available: {
    bg: '#edf8f2',
    border: '#cfe9dc',
    color: '#1f9d68',
    activeBg: '#dff2e8',
    hoverBg: '#e6f5ed',
  },
  Moderate: {
    bg: '#fff6e2',
    border: '#f3dfaa',
    color: '#b7791f',
    activeBg: '#ffedc2',
    hoverBg: '#fff1cf',
  },
  Overloaded: {
    bg: '#fff1ef',
    border: '#ffd8d3',
    color: '#dc2626',
    activeBg: '#ffe3de',
    hoverBg: '#ffebe7',
  },
} as const;

function getSummaryCards(data: WorkloadSummaryModel) {
  const workloadWeightColors = getWorkloadWeightMetricColors(data.capacityPercentage);
  const overloadedColors = getOverloadedMetricColors(data.overloadedMembers);

  return [
    {
      label: 'Total Team',
      value: data.totalTeamMembers.toString(),
      accent: workloadMetricColors.totalTeam,
      background: '#fdfefe',
      borderColor: '#d9e6ff',
    },
    {
      label: 'Total Tasks',
      value: data.totalTasks.toString(),
      accent: workloadMetricColors.totalTasks,
      background: '#fdfefe',
      borderColor: '#d9e6ff',
    },
    {
      label: 'Effort Hours',
      value: `${data.totalEffortHours}h`,
      accent: workloadMetricColors.effortHours,
      background: '#fdfefe',
      borderColor: '#d8e4fb',
    },
    {
      label: 'Workload Weight',
      value: `${data.capacityPercentage}%`,
      accent: workloadWeightColors.accent,
      background: '#fdfefe',
      borderColor: workloadWeightColors.borderColor,
    },
    {
      label: 'Overloaded',
      value: data.overloadedMembers.toString(),
      accent: overloadedColors.accent,
      background: '#fdfefe',
      borderColor: overloadedColors.borderColor,
    },
  ];
}

export function WorkloadOverview({
  data,
  error,
  isLoading,
  period,
  search,
  sortBy,
  viewMode,
  customStartDate,
  customEndDate,
  onPeriodChange,
  onSearchChange,
  onSortChange,
  onViewModeChange,
  onCustomStartDateChange,
  onCustomEndDateChange,
}: WorkloadOverviewProps) {
  const [statusFilter, setStatusFilter] = useState<WorkloadStatusFilter>('All');
  const [roleFilter, setRoleFilter] = useState<WorkloadRoleFilter>('All');
  const roleOptions = useMemo(
    () =>
      assignmentSpecializations.filter((specialization) =>
        data?.members.some((member) => member.specialization === specialization),
      ),
    [data],
  );
  const visibleMembers = useMemo(() => {
    if (!data) {
      return [];
    }

    const normalizedSearch = search.trim().toLowerCase();
    const filteredMembers = data.members.filter((member) => {
      const matchesStatus = statusFilter === 'All' || member.status === statusFilter;
      const matchesRole = roleFilter === 'All' || member.specialization === roleFilter;
      const matchesSearch = normalizedSearch.length === 0
        || member.fullName.toLowerCase().includes(normalizedSearch)
        || member.email.toLowerCase().includes(normalizedSearch)
        || member.jobTitle.toLowerCase().includes(normalizedSearch)
        || member.teamName.toLowerCase().includes(normalizedSearch);

      return matchesStatus && matchesRole && matchesSearch;
    });

    return [...filteredMembers].sort((left, right) => {
      const primaryDelta = compareMembers(left, right, sortBy);
      if (primaryDelta !== 0) {
        return primaryDelta;
      }

      const statusDelta = getWorkloadPriority(left.status) - getWorkloadPriority(right.status);
      if (statusDelta !== 0) {
        return statusDelta;
      }

      if (left.capacityPercentage !== right.capacityPercentage) {
        return left.capacityPercentage - right.capacityPercentage;
      }

      return left.fullName.localeCompare(right.fullName);
    });
  }, [data, roleFilter, search, sortBy, statusFilter]);

  return (
    <Stack spacing={3.5}>
      <Stack
        direction={{ xs: 'column', xl: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', xl: 'center' }}
        spacing={2}
      >
        <Box>
          <Typography sx={{ fontSize: 28, lineHeight: 1.08, fontWeight: 700, color: 'text.primary', letterSpacing: '-0.03em' }}>
            Workload Overview
          </Typography>
          <Typography sx={{ mt: 0.9, color: 'text.secondary' }}>
            Monitor and distribute tasks for your team.
          </Typography>
        </Box>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', md: 'center' }}>
          <Paper
            sx={{
              p: 0.5,
              borderRadius: '14px',
              bgcolor: appColors.light.background.muted,
              boxShadow: 'none',
              overflow: 'hidden',
            }}
          >
            <ToggleButtonGroup
              size="small"
              value={period}
              exclusive
              onChange={(_, value: WorkloadPeriod | null) => value && onPeriodChange(value)}
              sx={{
                gap: 0,
                borderRadius: '12px',
                overflow: 'hidden',
                '& .MuiToggleButtonGroup-grouped': {
                  margin: 0,
                  border: 'none',
                  borderRadius: 0,
                },
                '& .MuiToggleButtonGroup-grouped:not(:first-of-type)': {
                  borderLeft: `1px solid ${appColors.light.border.default}`,
                },
                '& .MuiToggleButtonGroup-grouped:first-of-type': {
                  borderTopLeftRadius: '10px',
                  borderBottomLeftRadius: '10px',
                },
                '& .MuiToggleButtonGroup-grouped:last-of-type': {
                  borderTopRightRadius: '10px',
                  borderBottomRightRadius: '10px',
                },
              }}
            >
              {periodOptions.map((option) => (
                <ToggleButton
                  key={option.value}
                  value={option.value}
                  sx={{
                    border: 'none',
                    px: 2.25,
                    color: 'text.secondary',
                    fontWeight: 500,
                    textTransform: 'none',
                    minHeight: 42,
                    '&.Mui-selected': {
                      bgcolor: appColors.light.background.paper,
                      color: 'text.primary',
                      boxShadow: '0 8px 18px rgba(15, 23, 42, 0.08)',
                    },
                    '&.Mui-selected:first-of-type': {
                      borderTopLeftRadius: '10px',
                      borderBottomLeftRadius: '10px',
                    },
                    '&.Mui-selected:last-of-type': {
                      borderTopRightRadius: '10px',
                      borderBottomRightRadius: '10px',
                    },
                  }}
                >
                  {option.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Paper>

          <Button
            component={Link}
            to="/tasks/new"
            variant="contained"
            startIcon={<AddRoundedIcon />}
            sx={{
              minWidth: 148,
              py: 1.4,
              bgcolor: 'primary.main',
              fontWeight: 500,
            }}
          >
            Create Task
          </Button>
        </Stack>
      </Stack>

      {period === 'custom' && (
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            label="Start Date"
            type="date"
            value={customStartDate}
            onChange={(event) => onCustomStartDateChange(event.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ width: { xs: '100%', md: 220 } }}
          />
          <TextField
            label="End Date"
            type="date"
            value={customEndDate}
            onChange={(event) => onCustomEndDateChange(event.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ width: { xs: '100%', md: 220 } }}
          />
        </Stack>
      )}

      {error && !data ? <Alert severity="warning">{error}</Alert> : null}

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            xl: 'repeat(5, minmax(0, 1fr))',
          },
        }}
      >
        {(data ? getSummaryCards(data) : getSummaryCards({
          startDate: '',
          endDate: '',
          totalTeamMembers: 0,
          totalTasks: 0,
          totalEffortHours: 0,
          totalWeight: 0,
          capacityPercentage: 0,
          overloadedMembers: 0,
          teams: [],
          members: [],
        } as WorkloadSummaryModel)).map((item) => (
          <Box key={item.label}>
            <SummaryCard
              label={item.label}
              value={data ? item.value : '--'}
              accent={item.accent}
              background={item.background}
              borderColor={item.borderColor}
            />
          </Box>
        ))}
      </Box>

      <Paper
        sx={{
          p: 2.5,
          borderRadius: '16px',
          bgcolor: appColors.light.background.accent,
          borderColor: 'divider',
          boxShadow: 'none',
        }}
      >
        <Stack spacing={2.1}>
          <Stack direction={{ xs: 'column', xl: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xl: 'center' }}>
            <TextField
              placeholder="Search team members..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              sx={{ ...controlFieldSx, flex: 1, maxWidth: 460 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ color: '#7b8ba6', fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <TextField
                select
                label="Role"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value as WorkloadRoleFilter)}
                sx={{ ...controlFieldSx, minWidth: 190 }}
              >
                <MenuItem value="All">All Roles</MenuItem>
                {roleOptions.map((specialization) => (
                  <MenuItem key={specialization} value={specialization}>
                    {specializationLabel[specialization]}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Sort"
                value={sortBy}
                onChange={(event) => onSortChange(event.target.value as WorkloadSort)}
                sx={{ ...controlFieldSx, minWidth: 180 }}
              >
                <MenuItem value="workload">Highest workload</MenuItem>
                <MenuItem value="workloadAsc">Lowest workload</MenuItem>
                <MenuItem value="effort">Effort</MenuItem>
                <MenuItem value="tasks">Tasks</MenuItem>
                <MenuItem value="name">Name</MenuItem>
              </TextField>
            </Stack>
          </Stack>

          <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', lg: 'center' }} spacing={1.5}>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <LegendChip label="All" selected={statusFilter === 'All'} onClick={() => setStatusFilter('All')} />
              <LegendChip label="Available" selected={statusFilter === 'Available'} onClick={() => setStatusFilter('Available')} />
              <LegendChip label="Moderate" selected={statusFilter === 'Moderate'} onClick={() => setStatusFilter('Moderate')} />
              <LegendChip label="Overloaded" selected={statusFilter === 'Overloaded'} onClick={() => setStatusFilter('Overloaded')} />
            </Stack>

            <ToggleButtonGroup
              size="small"
              value={viewMode}
              exclusive
              onChange={(_, value: 'grid' | 'list' | null) => value && onViewModeChange(value)}
              sx={{
                p: 0.35,
                borderRadius: '12px',
                bgcolor: '#edf3fb',
                border: '1px solid',
                borderColor: 'divider',
                gap: 0.4,
                '& .MuiToggleButtonGroup-grouped': {
                  border: 'none',
                  borderRadius: '10px !important',
                  minWidth: 42,
                  color: '#6b7890',
                  transition: 'background-color 180ms ease, color 180ms ease, box-shadow 180ms ease',
                  '&:hover': {
                    bgcolor: '#e3ecf8',
                  },
                  '&.Mui-selected': {
                    bgcolor: '#ffffff',
                    color: '#172033',
                    boxShadow: '0 4px 10px rgba(15, 23, 42, 0.08)',
                  },
                  '&.Mui-selected:hover': {
                    bgcolor: '#ffffff',
                  },
                },
              }}
            >
              <ToggleButton value="grid" sx={{ px: 1.6 }}>
                <ViewModuleRoundedIcon />
              </ToggleButton>
              <ToggleButton value="list" sx={{ px: 1.6 }}>
                <ViewAgendaOutlinedIcon />
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </Stack>
      </Paper>

      {isLoading && data ? (
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <CircularProgress size={18} />
          <Typography color="text.secondary">Refreshing workload data...</Typography>
        </Stack>
      ) : null}

      {period === 'custom' && (!customStartDate || !customEndDate) ? (
        <Alert severity="info">Choose a start and end date to view a custom workload range.</Alert>
      ) : null}

      {!isLoading && data && visibleMembers.length === 0 ? (
        <Paper sx={{ p: 4, borderRadius: 3.5, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ color: 'text.primary', fontWeight: 600 }}>
            No members match the current filters.
          </Typography>
          <Typography sx={{ mt: 1, color: 'text.secondary' }}>
            Try another role, status, search term, or time range.
          </Typography>
        </Paper>
      ) : null}

      <Grid container spacing={2.5}>
        {visibleMembers.map((member) => (
          <Grid key={member.memberId} size={{ xs: 12, xl: viewMode === 'grid' ? 4 : 12 }}>
            <WorkloadCard
              member={member}
              viewMode={viewMode}
              detailsHref={buildMemberDetailsHref(member.memberId, period, customStartDate, customEndDate)}
            />
          </Grid>
        ))}
      </Grid>
    </Stack>
  );
}

interface SummaryCardProps {
  label: string;
  value: string;
  accent: string;
  background: string;
  borderColor: string;
}

function SummaryCard({ label, value, accent, background, borderColor }: SummaryCardProps) {
  return (
    <Paper
      sx={{
        p: 2.1,
        borderRadius: '16px',
        border: '1px solid',
        borderColor,
        bgcolor: background,
        minHeight: 96,
        boxShadow: 'none',
      }}
    >
      <Typography sx={{ color: '#64748b', fontSize: 11.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </Typography>
      <Typography sx={{ mt: 0.9, color: accent, fontSize: 26, lineHeight: 1.15, fontWeight: 700 }}>
        {value}
      </Typography>
    </Paper>
  );
}

interface LegendChipProps {
  label: WorkloadStatusFilter;
  selected: boolean;
  onClick: () => void;
}

function LegendChip({ label, selected, onClick }: LegendChipProps) {
  const tone =
    label === 'All'
      ? {
          bg: '#eef3fb',
          border: '#d7e0ec',
          color: '#5f6b85',
          activeBg: '#e2ebf8',
          hoverBg: '#e8f0fa',
        }
      : filterChipStyles[label];

  return (
    <Chip
      label={label}
      component="button"
      clickable
      onClick={onClick}
      sx={{
        height: 34,
        borderRadius: '999px',
        border: '1px solid',
        borderColor: selected ? tone.color : tone.border,
        bgcolor: selected ? tone.activeBg : tone.bg,
        color: tone.color,
        transition: 'background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease',
        '&:hover': {
          bgcolor: selected ? tone.activeBg : tone.hoverBg,
          boxShadow: '0 4px 10px rgba(15, 23, 42, 0.06)',
          transform: 'translateY(-1px)',
        },
        '& .MuiChip-label': {
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontWeight: 600,
          paddingInline: '12px',
        },
      }}
    />
  );
}

function buildMemberDetailsHref(memberId: string, period: WorkloadPeriod, startDate: string, endDate: string) {
  const params = new URLSearchParams({ period });
  if (period === 'custom') {
    if (startDate) {
      params.set('startDate', startDate);
    }
    if (endDate) {
      params.set('endDate', endDate);
    }
  }

  return `/members/${memberId}?${params.toString()}`;
}

function compareMembers(left: WorkloadSummaryModel['members'][number], right: WorkloadSummaryModel['members'][number], sortBy: WorkloadSort) {
  switch (sortBy) {
    case 'name':
      return left.fullName.localeCompare(right.fullName);
    case 'tasks':
      return right.totalTasks - left.totalTasks;
    case 'effort':
      return right.totalEffortHours - left.totalEffortHours;
    case 'workloadAsc':
      return left.totalWeight - right.totalWeight;
    case 'workload':
    default:
      return right.totalWeight - left.totalWeight;
  }
}
