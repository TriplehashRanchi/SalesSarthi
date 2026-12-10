'use client';
import { useEffect, useState } from 'react';
import { Button, Drawer } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconPlus } from '@tabler/icons-react';
import CustomerAppointments from '@/components/customers/CustomerAppointments';

// A customer's appointments in a side drawer (customer lists). Same screen as on the profile.
// startWithForm: open straight on "Add appointment". onChange: after an appointment is saved or deleted.
// isAdmin: can give appointments to any team member (team members book for themselves).
const AppointmentDrawer = ({ customer, opened, onClose, startWithForm = false, onChange, isAdmin = true }) => {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const [addSignal, setAddSignal] = useState(0);

  useEffect(() => {
    if (opened && startWithForm) setAddSignal((n) => n + 1);
  }, [opened, startWithForm]);

  // Title: "Appointments · Name" with a small Add button right next to it.
  const title = (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 py-1">
      <span className="min-w-0 break-words">{`Appointments${customer?.full_name ? ` · ${customer.full_name}` : ''}`}</span>
      {customer?.id && (
        <Button size="sm" color="blue" radius="md" leftIcon={<IconPlus size={16} />} onClick={() => setAddSignal((n) => n + 1)} className="shadow-sm">
          Add Appointment
        </Button>
      )}
    </div>
  );

  return (
    <Drawer opened={opened} onClose={onClose} title={title} padding="md" size={isPhone ? '100%' : 'xl'} position="right">
      {opened && customer?.id && (
        <div className="border-t border-gray-200 pt-3 dark:border-gray-700">
          <CustomerAppointments customer={customer} isAdmin={isAdmin} addSignal={addSignal} onChange={onChange} hideTitle />
        </div>
      )}
    </Drawer>
  );
};

export default AppointmentDrawer;
