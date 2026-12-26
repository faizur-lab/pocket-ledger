import { Outlet, useSearchParams } from 'react-router-dom';
import BottomNav from './BottomNav';
import ExpenseForm from './ExpenseForm';
import FAB from './FAB';
import Sheet from './Sheet';

export default function Layout() {
  // The quick-add sheet is part of the URL, so a notification can open it with #/expenses?add=1
  const [params, setParams] = useSearchParams();
  const close = () => setParams({}, { replace: true });

  return (
    <div className="mx-auto min-h-dvh max-w-md">
      <main className="px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(10rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <FAB onClick={() => setParams({ add: '1' })} />
      <BottomNav />
      <Sheet open={params.get('add') === '1'} title="Add expense" onClose={close}>
        <ExpenseForm onDone={close} />
      </Sheet>
    </div>
  );
}
