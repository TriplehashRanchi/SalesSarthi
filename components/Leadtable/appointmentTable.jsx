// src/components/AppointmentTable.jsx
'use client';

import useSortStatus from '@/hooks/useSortStatus';
import { DataTable } from 'mantine-datatable';
import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import sortBy from 'lodash/sortBy';
import { Menu, Button, Badge, Text, Tabs, LoadingOverlay, Alert, ActionIcon, Avatar } from '@mantine/core';
import { useRouter } from 'next/navigation';
import { IconArrowLeft, IconPencil, IconCalendarEvent, IconAlertCircle, IconCalendarDue, IconCalendarCheck, IconCalendarCancel, IconBriefcase, IconTarget, IconUser } from '@tabler/icons-react';
import AppointmentEditDrawer from './AppointmentEditDrawer';
import AppointmentStats from '../Leadtable/AppointmentStats';
import AppointmentFilterBar, { EMPTY_FILTERS, filterAppointments, tabForStatus } from '../Leadtable/AppointmentFilters';
import AppointmentRescheduleModal from '../Leadtable/AppointmentRescheduleModal';
import EmptyCalendarArt from '../Leadtable/EmptyCalendarArt';
import AppointmentCardMobile, { SourceBadge } from '../Leadtable/AppointmentCardMobile';
import { meetingLine } from '../customers/appointmentMeeting';
import { getAuth } from 'firebase/auth';
import { isFuture, isPast, parseISO, format, isValid } from 'date-fns';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const PAGE_SIZES = [10, 20, 30, 50, 100];

// Shown instead of an empty table: a friendly picture and a clear message.
const EmptyState = ({ title, hint, mood = 'sleepy' }) => (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-300 px-4 py-10 text-center dark:border-gray-700">
        <EmptyCalendarArt mood={mood} size={112} />
        <Text weight={600}>{title}</Text>
        {hint && <Text size="sm" color="dimmed" className="max-w-sm">{hint}</Text>}
    </div>
);

const AppointmentTable = () => {
    const router = useRouter();
    const [allAppointments, setAllAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('upcoming');

    // State for each tab's table
    const [upcomingPage, setUpcomingPage] = useState(1);
    const [upcomingPageSize, setUpcomingPageSize] = useState(PAGE_SIZES[0]);
    const [upcomingSortStatus, setUpcomingSortStatus, onUpcomingSortStatusChange] = useSortStatus({ columnAccessor: 'appointment_date', direction: 'asc' });

    const [completedPage, setCompletedPage] = useState(1);
    const [completedPageSize, setCompletedPageSize] = useState(PAGE_SIZES[0]);
    const [completedSortStatus, setCompletedSortStatus, onCompletedSortStatusChange] = useSortStatus({ columnAccessor: 'appointment_date', direction: 'desc' });

    const [pastMissedPage, setPastMissedPage] = useState(1);
    const [pastMissedPageSize, setPastMissedPageSize] = useState(PAGE_SIZES[0]);
    const [pastMissedSortStatus, setPastMissedSortStatus, onPastMissedSortStatusChange] = useSortStatus({ columnAccessor: 'appointment_date', direction: 'desc' });

    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [openDrawer, setOpenDrawer] = useState(false);

    // --- Data Fetching ---
    const fetchAppointments = async () => {
        setLoading(true);
        setError(null);
        try {
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) throw new Error('User not authenticated.');
            const token = await user.getIdToken();
            const response = await axios.get(`${API_URL}/api/appointments/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setAllAppointments(response.data || []);
        } catch (err) {
            console.error('Error fetching appointments:', err);
            setError(err.message || 'Failed to load appointments.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    // --- Search and filters ---
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const visibleAppointments = useMemo(() => filterAppointments(allAppointments, filters), [allAppointments, filters]);
    const changeFilters = (next) => {
        // Picking a status takes you straight to the tab that holds it.
        const tab = next.status !== filters.status ? tabForStatus(next.status) : null;
        if (tab) setActiveTab(tab);
        setFilters(next);
        setUpcomingPage(1);
        setCompletedPage(1);
        setPastMissedPage(1);
    };

    // --- Data Filtering and Sorting (No changes needed) ---
    const filterAndSortData = (data, filterFn, sortStatus) => {
        if (!Array.isArray(data)) return [];
        const filtered = data.filter(filterFn);
        if (sortStatus?.columnAccessor) {
            const sorted = sortBy(filtered, sortStatus.columnAccessor);
            return sortStatus.direction === 'desc' ? sorted.reverse() : sorted;
        }
        return filtered;
    };

    const upcomingAppointments = useMemo(() =>
        filterAndSortData(visibleAppointments, appt => (appt?.state ? appt.state === 'upcoming' : appt?.appointment_date && appt.status?.toLowerCase() === 'scheduled' && isFuture(parseISO(appt.appointment_date))), upcomingSortStatus),
        [visibleAppointments, upcomingSortStatus]
    );

    const completedAppointments = useMemo(() =>
        filterAndSortData(visibleAppointments, appt => (appt?.state ? appt.state === 'completed' : appt?.status?.toLowerCase() === 'completed'), completedSortStatus),
        [visibleAppointments, completedSortStatus]
    );

    const pastMissedAppointments = useMemo(() =>
        filterAndSortData(visibleAppointments, appt => (appt?.state ? appt.state === 'overdue' || appt.state === 'missed' || appt.state === 'cancelled' : appt?.appointment_date && appt.status?.toLowerCase() !== 'completed' && isPast(parseISO(appt.appointment_date))), pastMissedSortStatus),
        [visibleAppointments, pastMissedSortStatus]
    );

    // --- Data Pagination for Desktop Table (No changes needed) ---
    const paginateData = (data, page, pageSize) => {
        if (!Array.isArray(data)) return [];
        const from = (page - 1) * pageSize;
        return data.slice(from, from + pageSize);
    };

    const paginatedUpcoming = useMemo(() => paginateData(upcomingAppointments, upcomingPage, upcomingPageSize), [upcomingAppointments, upcomingPage, upcomingPageSize]);
    const paginatedCompleted = useMemo(() => paginateData(completedAppointments, completedPage, completedPageSize), [completedAppointments, completedPage, completedPageSize]);
    const paginatedPastMissed = useMemo(() => paginateData(pastMissedAppointments, pastMissedPage, pastMissedPageSize), [pastMissedAppointments, pastMissedPage, pastMissedPageSize]);

    // --- Event Handlers (No changes needed) ---
    const [rescheduleFor, setRescheduleFor] = useState(null);
    const canReschedule = (a) => String(a.status || '').toLowerCase() !== 'completed';
    // Visible on the row itself, so nobody has to find it inside a menu.
    const RescheduleButton = ({ appointment }) => canReschedule(appointment) ? (
        <Button variant="light" color="orange" size="xs" radius="xl" leftIcon={<IconCalendarEvent size={14} />} onClick={() => setRescheduleFor(appointment)} className="shrink-0">
            Reschedule
        </Button>
    ) : null;

    const handleManageAppointment = (appointment) => {
        setSelectedAppointment(appointment);
        setOpenDrawer(true);
    };

    const refreshAppointments = () => {
        fetchAppointments();
        setOpenDrawer(false);
    };

    const handleTabChange = (newTab) => setActiveTab(newTab);
    const handlePageSizeChange = (setter, pageSetter) => (newPageSize) => {
        setter(newPageSize);
        pageSetter(1);
    };

    // --- Helper Functions (No changes needed) ---
    const formatDate = (dateString) => {
        if (!dateString) return 'Date not set';
        try {
            const parsedDate = typeof dateString === 'string' ? parseISO(dateString.replace(' ', 'T')) : new Date(dateString);
            return isValid(parsedDate) ? format(parsedDate, 'MMM dd, yyyy hh:mm a') : 'Date not set';
        } catch { return 'Date not set'; }
    };

    const getStatusBadge = (status) => {
        switch (status?.toLowerCase()) {
            case 'scheduled': return <Badge color="blue" variant="light">Scheduled</Badge>;
            case 'completed': return <Badge color="green" variant="light">Completed</Badge>;
            case 'missed': return <Badge color="red" variant="light">Missed</Badge>;
            case 'overdue': return <Badge color="red" variant="filled">Overdue</Badge>;
            case 'cancelled': return <Badge color="gray" variant="light">Cancelled</Badge>;
            default: return <Badge color="orange" variant="light">{status || 'Unknown'}</Badge>;
        }
    };

    // --- Columns Definition (No changes needed) ---
    const commonColumns = [
        { accessor: 'appointment_date', title: 'Date & Time', render: (r) => (<div><Text size="sm">{formatDate(r.appointment_date)}</Text>{meetingLine(r) && <Text size="xs" color="dimmed">{meetingLine(r)}</Text>}</div>), sortable: true, width: 180 },
        { accessor: 'appointment_type', title: 'Type', sortable: true, width: 130, render: (r) => <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200">{r.appointment_type || '-'}</span> },
        { accessor: 'full_name', title: 'Customer/Lead', sortable: true, width: 200, render: (r) => (
            <div className="flex items-center gap-2">
                <Avatar color="blue" variant="light" radius="xl" size="sm">{(r.full_name || '?').trim().charAt(0).toUpperCase()}</Avatar>
                <div className="flex min-w-0 flex-col items-start gap-1">
                    <span className="font-medium leading-tight">{r.full_name || 'N/A'}</span>
                    <SourceBadge fromLead={r.from_lead} />
                </div>
            </div>
        ) },
        { accessor: 'staff_name', title: 'Assigned to', sortable: true, width: 140, render: (r) => (
            <div className="flex items-center gap-1.5">
                <IconUser size={14} className="shrink-0 text-gray-500" />
                <Text size="sm" className="break-words">{r.staff_name || 'Me (Admin)'}</Text>
            </div>
        ) },
        { accessor: 'status', title: 'Status', render: (r) => (<div className="flex flex-col items-start gap-1">{getStatusBadge(['overdue', 'missed'].includes(r.state) ? r.state : r.status)}{r.reschedule_count > 0 && <span className="text-xs text-gray-500">Rescheduled {r.reschedule_count}×</span>}</div>), sortable: true, width: 130 },
        { accessor: 'actions', title: 'Actions', textAlign: 'right', width: 170, render: (r) => (
            <div className="flex items-center justify-end gap-1">
                <RescheduleButton appointment={r} />
                <Menu withinPortal shadow="md" width={200} position="bottom-end">
                    <Menu.Target><ActionIcon variant="subtle" color="gray" aria-label="Manage appointment"><IconPencil size={18} /></ActionIcon></Menu.Target>
                    <Menu.Dropdown>
                        <Menu.Item onClick={() => handleManageAppointment(r)} icon={<IconPencil size={14} />}>Manage Appointment</Menu.Item>
                    </Menu.Dropdown>
                </Menu>
            </div>
        )},
        { accessor: 'notes', title: 'Notes', render: (r) => <Text truncate sx={{ maxWidth: 150 }} title={r.notes || undefined}>{r.notes || '-'}</Text>, width: 150 },
    ];

    // --- Row for Mobile View ---
    const AppointmentCard = ({ appointment }) => (
        <AppointmentCardMobile
            appointment={appointment}
            statusBadge={getStatusBadge(['overdue', 'missed'].includes(appointment.state) ? appointment.state : appointment.status)}
            showStaff={true}
            canReschedule={canReschedule(appointment)}
            onReschedule={() => setRescheduleFor(appointment)}
            onManage={() => handleManageAppointment(appointment)}
        />
    );

    return (
        <div className="panel relative mt-0 max-md:!border-0 max-md:!bg-transparent max-md:!p-0 max-md:!shadow-none dark:max-md:!bg-transparent md:mt-6">
            <div className="mb-4 flex items-center gap-2">
                <ActionIcon className="md:hidden" variant="subtle" color="dark" onClick={() => router.back()} aria-label="Back">
                    <IconArrowLeft size={22} />
                </ActionIcon>
                <div className="min-w-0 flex-1">
                    <h1 className="text-xl font-bold leading-tight sm:text-2xl">Appointments</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{upcomingAppointments.length} upcoming · {allAppointments.length} total</p>
                </div>
            </div>
            <LoadingOverlay visible={loading} overlayBlur={2} />
            {error && (
                <Alert icon={<IconAlertCircle size="1rem" />} title="Error!" color="red" withCloseButton onClose={() => setError(null)} mb="md">
                    {error}
                </Alert>
            )}

            <AppointmentStats appointments={allAppointments} status={filters.status} onPick={(status) => changeFilters({ ...filters, status })} />
            <AppointmentFilterBar all={allAppointments} filters={filters} onChange={changeFilters} showStaff={true} total={allAppointments.length} shown={visibleAppointments.length} />
            <Tabs value={activeTab} onTabChange={handleTabChange} variant="pills" radius="xl" color="blue">
                <div className="pb-1">
                    <Tabs.List
                        sx={{
                            flexWrap: 'nowrap',
                            gap: 6,
                            // On phones the three tabs share the row equally: no icons, tighter text, no sideways scroll.
                            '@media (max-width: 640px)': { '& .mantine-Tabs-tabIcon': { display: 'none' }, '& .mantine-Tabs-tabLabel': { fontSize: 13, overflow: 'visible' }, '& .mantine-Tabs-tab': { flex: 1, justifyContent: 'center', minWidth: 0 } },
                        }}
                    >
                        {[
                            { value: 'upcoming', label: 'Upcoming', icon: <IconCalendarDue size="1rem" />, count: upcomingAppointments.length },
                            { value: 'completed', label: 'Completed', icon: <IconCalendarCheck size="1rem" />, count: completedAppointments.length },
                            { value: 'past_missed', label: 'Overdue / Missed / Cancelled', short: 'Overdue', icon: <IconCalendarCancel size="1rem" />, count: pastMissedAppointments.length },
                        ].map((t) => (
                            <Tabs.Tab
                                key={t.value}
                                value={t.value}
                                icon={t.icon}
                                sx={{ whiteSpace: 'nowrap', padding: '8px 16px', '@media (max-width: 640px)': { padding: '8px 6px', minWidth: 0 } }}
                                rightSection={t.count > 0 ? (
                                    <Badge size="xs" variant="filled" sx={{ backgroundColor: activeTab === t.value ? 'rgba(255,255,255,0.3)' : '#ede9fe', color: activeTab === t.value ? 'inherit' : '#6d28d9' }}>{t.count}</Badge>
                                ) : null}
                            >
                                <span className="sm:hidden">{t.short || t.label}</span>
                                <span className="hidden sm:inline">{t.label}</span>
                            </Tabs.Tab>
                        ))}
                    </Tabs.List>
                </div>

                {/* --- Upcoming Appointments Panel --- */}
                <Tabs.Panel value="upcoming" pt="md">
                    {/* Mobile View - Cards */}
                    <div className="md:hidden">
                        {upcomingAppointments.map(appt => <AppointmentCard key={appt.id || appt.appointment_date} appointment={appt} />)}
                        {upcomingAppointments.length === 0 && !loading && <EmptyState mood="sleepy" title="No upcoming appointments" hint="Nothing is scheduled ahead right now." />}
                    </div>
                    {/* Desktop View - Table */}
                    <div className="hidden md:block">
                        {upcomingAppointments.length === 0 && !loading ? <EmptyState mood="sleepy" title="No upcoming appointments" hint="Nothing is scheduled ahead right now." /> : (
                        <DataTable highlightOnHover verticalSpacing="sm" className="table-hover whitespace-nowrap" records={paginatedUpcoming} columns={commonColumns} totalRecords={upcomingAppointments.length} recordsPerPage={upcomingPageSize} page={upcomingPage} onPageChange={setUpcomingPage} recordsPerPageOptions={PAGE_SIZES} onRecordsPerPageChange={handlePageSizeChange(setUpcomingPageSize, setUpcomingPage)} sortStatus={upcomingSortStatus} onSortStatusChange={onUpcomingSortStatusChange} minHeight={120} paginationColor="blue" noRecordsText="No upcoming appointments found" fetching={loading} />
                        )}
                    </div>
                </Tabs.Panel>

                {/* --- Completed Appointments Panel --- */}
                <Tabs.Panel value="completed" pt="md">
                    {/* Mobile View - Cards */}
                    <div className="md:hidden">
                        {completedAppointments.map(appt => <AppointmentCard key={appt.id || appt.appointment_date} appointment={appt} />)}
                        {completedAppointments.length === 0 && !loading && <EmptyState mood="done" title="No completed appointments" hint="Appointments you mark as completed will show up here." />}
                    </div>
                    {/* Desktop View - Table */}
                    <div className="hidden md:block">
                        {completedAppointments.length === 0 && !loading ? <EmptyState mood="done" title="No completed appointments" hint="Appointments you mark as completed will show up here." /> : (
                        <DataTable highlightOnHover verticalSpacing="sm" className="table-hover whitespace-nowrap" records={paginatedCompleted} columns={commonColumns} totalRecords={completedAppointments.length} recordsPerPage={completedPageSize} page={completedPage} onPageChange={setCompletedPage} recordsPerPageOptions={PAGE_SIZES} onRecordsPerPageChange={handlePageSizeChange(setCompletedPageSize, setCompletedPage)} sortStatus={completedSortStatus} onSortStatusChange={onCompletedSortStatusChange} minHeight={120} paginationColor="blue" noRecordsText="No completed appointments found" fetching={loading} />
                        )}
                    </div>
                </Tabs.Panel>

                {/* --- Past & Missed Appointments Panel --- */}
                <Tabs.Panel value="past_missed" pt="md">
                    {/* Mobile View - Cards */}
                    <div className="md:hidden">
                        {pastMissedAppointments.map(appt => <AppointmentCard key={appt.id || appt.appointment_date} appointment={appt} />)}
                        {pastMissedAppointments.length === 0 && !loading && <EmptyState mood="happy" title="No past or missed appointments" hint="Nothing was missed. Nice work!" />}
                    </div>
                    {/* Desktop View - Table */}
                    <div className="hidden md:block">
                        {pastMissedAppointments.length === 0 && !loading ? <EmptyState mood="happy" title="No past or missed appointments" hint="Nothing was missed. Nice work!" /> : (
                        <DataTable highlightOnHover verticalSpacing="sm" className="table-hover whitespace-nowrap" records={paginatedPastMissed} columns={commonColumns} totalRecords={pastMissedAppointments.length} recordsPerPage={pastMissedPageSize} page={pastMissedPage} onPageChange={setPastMissedPage} recordsPerPageOptions={PAGE_SIZES} onRecordsPerPageChange={handlePageSizeChange(setPastMissedPageSize, setPastMissedPage)} sortStatus={pastMissedSortStatus} onSortStatusChange={onPastMissedSortStatusChange} minHeight={120} paginationColor="blue" noRecordsText="No past due or missed appointments found" fetching={loading} />
                        )}
                    </div>
                </Tabs.Panel>
            </Tabs>

            {/* Edit Drawer (No changes needed) */}
            <AppointmentRescheduleModal appointment={rescheduleFor} opened={!!rescheduleFor} onClose={() => setRescheduleFor(null)} onUpdate={refreshAppointments} />
            <AppointmentEditDrawer
                appointment={selectedAppointment}
                opened={openDrawer}
                onClose={() => setOpenDrawer(false)}
                onUpdate={refreshAppointments}
                canDelete
            />
        </div>
    );
};

export default AppointmentTable;