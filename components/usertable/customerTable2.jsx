'use client';

import useSortStatus from '@/hooks/useSortStatus';
import { DataTable } from 'mantine-datatable';
import { useProductExpansion, productsSummary } from '@/components/customers/CustomerProductsRow';
import { useEffect, useMemo, useState, useRef } from 'react';
import axios from 'axios';
import sortBy from 'lodash/sortBy';
import { useRouter } from 'next/navigation';
// replace Drawer import with Modal
import { Menu, Button, Modal, ScrollArea, Text, Divider, Badge, Checkbox, Group, FileInput, Paper, ActionIcon } from '@mantine/core';
import IconPencil from '../icon/icon-pencil';
import IconTrash from '../icon/icon-trash-lines';
// import IconUpload from '../icon/icon-upload-cloud';
import AppointmentDrawer from './AppointmentDrawer';
import IconMailDot from '../icon/icon-mail-dot';
import { getAuth } from 'firebase/auth';
import { IconDotsVertical, IconFileExport, IconUpload, IconPlus, IconColumns } from '@tabler/icons-react';
import CsvCustomersUpload from '@/components/CsvUpload/CsvCustomerUpload';
import CustomerExportModal from '@/components/customers/CustomerExportModal';
import { buildCustomerColumns, CustomerColumnsModal, useCustomerColumns } from '@/components/customers/CustomerColumns';
import { useCustomerFolders } from '@/components/customers/customerFolderApi';
import { Pagination } from '@mantine/core';
import CustomerQuickActions from '@/components/common/CustomerQuickActions';
import { CustomerFolderSelect, CustomerSummaryCards } from '@/components/customers/CustomerFolders';

const CustomerTable = () => {
    /* ─────────── existing state ─────────── */
    const [customers, setCustomers] = useState([]);
    const [page, setPage] = useState(1);
    const PAGE_SIZES = [10, 20, 30, 50, 100];
    const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
    const [recordsData, setRecordsData] = useState(customers);
    const [search, setSearch] = useState('');
    // Newest first: a customer just added or converted from a lead shows at the top.
    const [sortStatus, setSortStatus, onSortStatusChange] = useSortStatus({
        columnAccessor: 'recent_at',
        direction: 'desc',
    });

    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [openDrawer, setOpenDrawer] = useState(false);

    /* ─────────── NEW state ─────────── */
    const [selectedIds, setSelectedIds] = useState([]); // checkbox picks
    const [csvModalOpen, setCsvModalOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);

    const fileRef = useRef(null);

    const router = useRouter();
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

    /* ─────────── helpers ─────────── */
    const fetchCustomers = async () => {
        try {
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) {
                alert('You must be logged in!');
                return;
            }
            const token = await user.getIdToken();
            const response = await axios.get(`${API_URL}/api/customers/user`, {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
            });
            setCustomers(response.data);
        } catch (error) {
            console.error('Error fetching customers:', error);
        }
    };

    const handleManageAppointments = (customer) => {
        setSelectedCustomer(customer);
        setOpenDrawer(true);
    };

    const handleEditCustomer = (customer) => {
        router.push(`/usereditcustomer/${customer.id}`);
    };

    /* ─────────── NEW checkbox helpers ─────────── */
    const toggleSelect = (id) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

    const toggleSelectAll = () => {
        const pageIds = recordsData.map((r) => r.id);
        const allSelected = pageIds.every((id) => selectedIds.includes(id));
        setSelectedIds((prev) => (allSelected ? prev.filter((id) => !pageIds.includes(id)) : [...new Set([...prev, ...pageIds])]));
    };

    /* ─────────── effects (unchanged + updated) ─────────── */
    useEffect(() => {
        fetchCustomers();
    }, []);

    // Search + sort once, then page through it.
    const sortedCustomers = useMemo(() => {
        const q = search.toLowerCase();
        const filtered = customers.filter(
            (item) => (item.full_name || '').toLowerCase().includes(q) || (item.email || '').toLowerCase().includes(q) || (item.phone_number || '').toLowerCase().includes(q),
        );
        const sorted = sortBy(filtered, (c) => {
            const v = c[sortStatus.columnAccessor];
            return typeof v === 'string' ? v.trim().toLowerCase() : v;
        });
        return sortStatus.direction === 'desc' ? sorted.reverse() : sorted;
    }, [customers, search, sortStatus]);

    useEffect(() => {
        setPage(1);
    }, [search, sortStatus]);

    useEffect(() => {
        const from = (page - 1) * pageSize;
        setRecordsData(sortedCustomers.slice(from, from + pageSize));
    }, [page, pageSize, sortedCustomers]);

    const getNextAppointment = (appointments) => {
        if (!appointments || appointments.length === 0) return null;
        const upcoming = appointments.filter((appt) => new Date(appt.appointment_date) > new Date()).sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date));
        return upcoming.length ? upcoming[0] : null;
    };

    /* ─────────── JSX ─────────── */
    const productRows = useProductExpansion();
    const { config: columnConfig, setConfig: setColumnConfig, view: columnView } = useCustomerColumns();
    const [columnsOpen, setColumnsOpen] = useState(false);
    const { folders: allFolders } = useCustomerFolders();
    const folderName = Object.fromEntries((allFolders || []).map((f) => [f.id, f.name]));

    return (
        <div className="panel mt-6">
            <CustomerSummaryCards />

            {/* ⬇︎ Header / toolbar */}
            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center">
                <h5 className="text-lg font-semibold dark:text-white-light">Customer Table</h5>

                <input type="text" className="form-input w-auto md:ml-4" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />

                <div className="ml-auto flex gap-2">
                    <CustomerFolderSelect className="w-52" />
                    <Button variant="light" color="blue" leftIcon={<IconColumns size={16} />} onClick={() => setColumnsOpen(true)}>
                        Columns
                    </Button>
                    <Button variant="light" color="blue" leftIcon={<IconFileExport size={16} />} onClick={() => setExportOpen(true)}>
                        Export
                    </Button>
                    <Button color="blue" leftIcon={<IconPlus size={16} />} onClick={() => router.push('/useraddcustomer')}>
                        Add Customer
                    </Button>
                </div>
            </div>

            {/* ⬇︎ DataTable */}
            <div className="datatables hidden md:block">
                <DataTable
                    highlightOnHover
                    className="table-hover whitespace-nowrap"
                    records={recordsData}
                    rowExpansion={productRows.rowExpansion}
                    columns={[
                        // The team member's chosen columns (#10), limited to what their admin allows.
                        ...buildCustomerColumns(columnView, { productRows, folderName, getNextAppointment, onAppointment: handleManageAppointments }),
                        {
                            accessor: 'actions',
                            title: 'Actions',
                            render: (record) => (
                                <Menu withinPortal shadow="md" width={200}>
                                    <Menu.Target>
                                        <Button variant="transparent" compact>
                                            <IconPencil />
                                        </Button>
                                    </Menu.Target>
                                    <Menu.Dropdown>
                                        <Menu.Item onClick={() => handleEditCustomer(record)}>
                                            <Group gap={6}>
                                                <IconPencil /> Edit Customer
                                            </Group>
                                        </Menu.Item>
                                        <Menu.Item onClick={() => handleManageAppointments(record)}>
                                            <Group gap={6}>
                                                <IconMailDot /> Appointments
                                            </Group>
                                        </Menu.Item>
                                        <Menu.Item color="red" onClick={() => deleteCustomer(record.id)}>
                                            <Group gap={6}>
                                                <IconTrash /> Delete
                                            </Group>
                                        </Menu.Item>
                                    </Menu.Dropdown>
                                </Menu>
                            ),
                        },
                    ]}
                    totalRecords={sortedCustomers.length}
                    recordsPerPage={pageSize}
                    page={page}
                    onPageChange={(p) => setPage(p)}
                    recordsPerPageOptions={PAGE_SIZES}
                    onRecordsPerPageChange={setPageSize}
                    sortStatus={sortStatus}
                    onSortStatusChange={onSortStatusChange}
                />
            </div>

            {/* ─── Mobile Customer List ─── */}
            <div className="block md:hidden">
                {/* Bulk toolbar (delete + export) */}
                <Group className="px-3 py-2" position="apart" noWrap>
                    <CustomerFolderSelect size="xs" className="min-w-0 flex-1" />
                    <Button size="xs" color="blue" onClick={() => router.push('/useraddcustomer')} leftIcon={<IconPlus size={14} />}>
                        Add Customer
                    </Button>
                </Group>

                <ScrollArea style={{ height: 'calc(100vh - 160px)' }} px="xs" scrollbarSize={0}>
                    {recordsData.map((cust) => {
                        const isSel = selectedIds.includes(cust.id);
                        const nextAppt = getNextAppointment(cust.appointments);
                        return (
                            <Paper key={cust.id} p="xs" withBorder shadow="xs" mb="xs" className="flex items-start justify-between">
                                {/* Main info */}
                                <div className="flex-1 mr-2">
                                    <Group position="apart" noWrap>
                                        <Text weight={500} lineClamp={1}>
                                            {cust.full_name}
                                        </Text>
                                        <Checkbox checked={isSel} onChange={() => toggleSelect(cust.id)} />
                                    </Group>
                                    <Text size="xs" color="dimmed">
                                        {cust.phone_number}
                                    </Text>
                                    {cust.products?.length > 0 && (
                                        <Text size="xs" color="dimmed" lineClamp={1}>
                                            {productsSummary(cust.products)}
                                        </Text>
                                    )}
                                    {nextAppt && (
                                        <Badge size="xs" color="blue" variant="light" mt="xs">
                                            {new Date(nextAppt.appointment_date).toLocaleDateString()} @{' '}
                                            {new Date(nextAppt.appointment_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </Badge>
                                    )}
                                    <div className="mt-2">
                                        <CustomerQuickActions customer={cust} onAppointment={handleManageAppointments} size="lg" />
                                    </div>
                                </div>

                                {/* Actions menu */}
                                <Menu shadow="md" withinPortal>
                                    <Menu.Target>
                                        <ActionIcon size="sm" variant="subtle">
                                            <IconDotsVertical size={18} />
                                        </ActionIcon>
                                    </Menu.Target>
                                    <Menu.Dropdown>
                                        <Menu.Item icon={<IconPencil size={14} />} onClick={() => handleEditCustomer(cust)}>
                                            Edit
                                        </Menu.Item>
                                        <Menu.Item icon={<IconMailDot size={14} />} onClick={() => handleManageAppointments(cust)}>
                                            Appointments
                                        </Menu.Item>
                                        <Menu.Item icon={<IconTrash size={14} />} color="red" onClick={() => deleteCustomer(cust.id)}>
                                            Delete
                                        </Menu.Item>
                                    </Menu.Dropdown>
                                </Menu>
                            </Paper>
                        );
                    })}
                </ScrollArea>
                <Group position="center" spacing="xs" my="xs">
                    <Pagination page={page} onChange={setPage} total={Math.ceil(sortedCustomers.length / pageSize)} size="xs" />
                </Group>
            </div>

            {/* ⬇︎ Existing appointment drawer */}
            <AppointmentDrawer customer={selectedCustomer} opened={openDrawer} onClose={() => setOpenDrawer(false)} />

            <CustomerExportModal opened={exportOpen} onClose={() => setExportOpen(false)} selectedIds={selectedIds} />
            <CustomerColumnsModal opened={columnsOpen} onClose={() => setColumnsOpen(false)} config={columnConfig} onSaved={setColumnConfig} />
            <CsvCustomersUpload
                opened={csvModalOpen}
                onClose={() => setCsvModalOpen(false)}
                onSuccess={fetchCustomers} // refresh after import
            />
        </div>
    );
};

export default CustomerTable;
