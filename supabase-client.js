// supabase-client.js — Client-side Supabase helper (no server needed)
// All pages use this to interact with Supabase directly

// Default (fallback) values — kept for local testing only.
const DEFAULT_SUPABASE_URL = 'https://mblvhctzxefuodxvfoee.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1ibHZoY3R6eGVmdW9keHZmb2VlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzODY0MDksImV4cCI6MjA4MDk2MjQwOX0.GMPQik7l39T8i2nKvTtJLINamP2IoUuNmS713ciyGPM';

// At runtime we prefer values injected via `env.js` which writes to `window.__env`.
// This allows Netlify to provide environment variables during build time.
const SUPABASE_URL = (typeof window !== 'undefined' && window.__env && window.__env.SUPABASE_URL) || DEFAULT_SUPABASE_URL;
const SUPABASE_ANON_KEY = (typeof window !== 'undefined' && window.__env && window.__env.SUPABASE_ANON) || DEFAULT_SUPABASE_ANON_KEY;

// Initialize Supabase client (if using the official library it can be attached to window.supabaseClient)
let supabase = null;
try {
  supabase = (typeof window !== 'undefined' && window.supabaseClient) || createSupabaseClient();
} catch (e) {
  console.error('Failed to initialize Supabase', e);
}

function createSupabaseClient() {
  // For the simple demo we use REST API via fetch and the anon key.
  return { url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY };
}

// Helper: Fetch from Supabase REST API
async function supabaseRequest(table, method = 'GET', body = null, filters = '') {
  const url = `${SUPABASE_URL}/rest/v1/${table}${filters}`;
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    }
  };
  if (body) options.body = JSON.stringify(body);
  try {
    const res = await fetch(url, options);
    if (!res.ok) {
      const err = await res.text();
      throw new Error(err);
    }
    return await res.json();
  } catch (e) {
    console.error('Supabase request failed', e);
    throw e;
  }
}

// --- Auth Functions ---

async function signupUser(email, password, name) {
  // Hash password client-side (basic; use bcrypt for production)
  const hashedPassword = await hashPassword(password);
  
  try {
    const response = await supabaseRequest('users', 'POST', {
      email,
      name: name || '',
      password: hashedPassword
    });
    
    // Store user session locally
    const user = { id: response[0]?.id || null, email, name: response[0]?.name || '' };
    localStorage.setItem('swapit_user', JSON.stringify(user));
    localStorage.setItem('swapit_token', generateSimpleJWT(user));
    
    return { user, success: true };
  } catch (err) {
    return { error: err.message || 'Signup failed', success: false };
  }
}

async function loginUser(email, password) {
  try {
    // Fetch user from Supabase
    const users = await supabaseRequest('users', 'GET', null, `?email=eq.${encodeURIComponent(email)}`);
    
    if (!users || users.length === 0) {
      return { error: 'Invalid credentials', success: false };
    }
    
    const user = users[0];
    const hashedPassword = await hashPassword(password);
    
    // Compare passwords (client-side comparison for demo; not secure for production)
    // In production, use server-side verification
    if (user.password !== hashedPassword) {
      return { error: 'Invalid credentials', success: false };
    }
    
    // Store session
    const userData = { id: user.id, email: user.email, name: user.name };
    localStorage.setItem('swapit_user', JSON.stringify(userData));
    localStorage.setItem('swapit_token', generateSimpleJWT(userData));
    
    return { user: userData, success: true };
  } catch (err) {
    return { error: err.message || 'Login failed', success: false };
  }
}

function logoutUser() {
  localStorage.removeItem('swapit_user');
  localStorage.removeItem('swapit_token');
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('swapit_user') || 'null');
  } catch (e) {
    return null;
  }
}

// --- Product Functions ---

async function fetchProducts() {
  try {
    return await supabaseRequest('products', 'GET');
  } catch (err) {
    console.error('Failed to fetch products', err);
    return [];
  }
}

async function addProduct(name, price, image, description) {
  const user = getCurrentUser();
  const adminEmail = 'saxenabhavya15@gmail.com';
  
  if (!user || user.email.toLowerCase() !== adminEmail.toLowerCase()) {
    throw new Error('Admin privileges required');
  }
  
  try {
    const response = await supabaseRequest('products', 'POST', {
      name,
      price: parseFloat(price),
      image: image || '',
      description: description || ''
    });
    return response[0] || response;
  } catch (err) {
    throw new Error(err.message || 'Failed to add product');
  }
}

// --- Order Functions ---

async function createOrder(cart, customer) {
  try {
    const products = await fetchProducts();
    
    // Calculate amount server-side equivalent (client-side for demo)
    let amount = 0;
    Object.keys(cart).forEach(id => {
      const p = products.find(x => String(x.id) === String(id));
      if (p) amount += (p.price || 0) * (cart[id] || 0);
    });
    
    if (amount <= 0) throw new Error('Cart empty');
    
    // Create Razorpay order (client-side; in production, use backend)
    const orderId = 'order_' + Date.now();
    
    // Insert into Supabase
    const response = await supabaseRequest('orders', 'POST', {
      id: orderId,
      razorpay_order_id: orderId,
      amount: Math.round(amount * 100),
      currency: 'INR',
      status: 'created',
      customer: customer || {},
      cart: cart
    });
    
    return { orderId, amount: Math.round(amount * 100), success: true };
  } catch (err) {
    throw new Error(err.message || 'Failed to create order');
  }
}

async function updateOrderStatus(orderId, status, paymentId) {
  try {
    await supabaseRequest('orders', 'PATCH', { status, razorpay_payment_id: paymentId }, `?id=eq.${orderId}`);
    return { success: true };
  } catch (err) {
    throw new Error(err.message || 'Failed to update order');
  }
}

// --- Utility Functions ---

function generateSimpleJWT(user) {
  // Simple JWT for demo (not secure; use real JWT library in production)
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ sub: user.id, email: user.email, iat: Date.now() }));
  const signature = btoa('demo-signature');
  return `${header}.${payload}.${signature}`;
}

async function hashPassword(password) {
  // Simple hash for demo (NOT secure; use bcryptjs in production)
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Export for use in pages
window.SupabaseClient = {
  signupUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  fetchProducts,
  addProduct,
  createOrder,
  updateOrderStatus,
  supabaseRequest
};
