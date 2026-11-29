import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import StoreLayout from './storefront/layout/StoreLayout';
import Home from './storefront/pages/Home';
import Shop from './storefront/pages/Shop';
import Product from './storefront/pages/Product';
import Cart from './storefront/pages/Cart';
import Checkout, { OrderConfirmed } from './storefront/pages/Checkout';
import Account from './storefront/pages/Account';
import { Help, Policies, Wishlist } from './storefront/pages/Info';
import AdminApp from './admin/AdminApp';

/**
 * The hosted demo runs inside a sandboxed frame where the URL bar cannot be used for routing,
 * so `--mode demo` uses an in-memory router. Local dev and production use real URLs.
 */
function Router({ children }: { children: ReactNode }) {
  if (import.meta.env.VITE_ROUTER === 'memory') {
    const start = import.meta.env.VITE_START || '/';
    return <MemoryRouter initialEntries={[start]}>{children}</MemoryRouter>;
  }
  return <BrowserRouter>{children}</BrowserRouter>;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
        <Route element={<StoreLayout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="p/:id" element={<Product />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="order/:ref" element={<OrderConfirmed />} />
          <Route path="account/:tab?" element={<Account />} />
          <Route path="wishlist" element={<Wishlist />} />
          <Route path="help" element={<Help />} />
          <Route path="policies" element={<Policies />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </Router>
  );
}
