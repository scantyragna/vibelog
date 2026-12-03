export type Category = {
  id: number;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at: string;
};

export type Product = {
  id: number;
  owner_id?: number | null;
  category_id: number | null;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  compare_at_cents: number | null;
  sku: string;
  stock: number;
  image: string;
  unit_label: string;
  turnaround: string;
  made_to_order: number;
  featured: number;
  published: number;
  created_at: string;
  updated_at: string;
};

export type ProductWithCategory = Product & {
  category_name: string | null;
  category_slug: string | null;
};

export type CategoryWithCount = Category & {
  product_count: number;
};

export type Settings = {
  id: number;
  store_slug?: string;
  store_name: string;
  brand_tag: string;
  logo_image: string;
  theme_primary: string;
  theme_accent: string;
  business_type: string;
  tagline: string;
  contact_email: string;
  phone: string;
  whatsapp: string;
  address: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  business_hours: string;
  currency: string;
  shipping_fee_cents: number;
  free_shipping_threshold_cents: number;
  announcement: string;
  hero_title: string;
  hero_text: string;
  about_text: string;
  turnaround_note: string;
  updated_at: string;
};

export type AdCreative = {
  id: number;
  platform: "Instagram" | "Facebook" | "TikTok";
  headline: string;
  body: string;
  call_to_action: string;
  hashtags: string;
  image_url: string;
  product_id: number | null;
  status: "draft" | "approved" | "scheduled" | "published" | "failed";
  scheduled_at: string;
  published_at: string;
  created_at: string;
};

export type AdMedia = {
  id: number;
  name: string;
  media_type: "image" | "video";
  path: string;
  created_at: string;
};

export type SocialConnection = {
  id: number;
  platform: "Instagram" | "Facebook" | "TikTok" | "YouTube" | "LinkedIn";
  handle: string;
  account_id: string;
  status: "disconnected" | "connected" | "pending";
  auto_post: number;
  oauth_state: string;
  access_token_encrypted: string;
  refresh_token_encrypted: string;
  expires_at: string;
  connected_at: string;
};

export type Invoice = {
  id: number;
  owner_id: number;
  order_id: number;
  invoice_number: string;
  status: "draft" | "issued" | "paid" | "cancelled";
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  issued_at: string;
  paid_at: string;
  created_at: string;
};

export type AdminUser = {
  id: number;
  email: string;
  name: string;
  created_at: string;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "in_production"
  | "ready"
  | "shipped"
  | "delivered"
  | "cancelled";

export type Order = {
  id: number;
  owner_id: number | null;
  order_number: string;
  access_token: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postal_code: string;
  country: string;
  notes: string;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  status: OrderStatus;
  admin_note: string;
  restocked: number;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  unit_price_cents: number;
  quantity: number;
};

export type OrderWithItems = Order & {
  items: OrderItem[];
};

export type OrderEvent = {
  id: number;
  order_id: number;
  message: string;
  created_at: string;
};

export type CartLine = {
  product: ProductWithCategory;
  quantity: number;
  line_total_cents: number;
};

export type Cart = {
  lines: CartLine[];
  item_count: number;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  free_shipping_remaining_cents: number;
  free_shipping_unlocked: boolean;
};

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

export type InquiryStatus = "new" | "in_progress" | "quoted" | "closed";

export type Inquiry = {
  id: number;
  reference: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  category_id: number | null;
  product_id: number | null;
  quantity: string;
  budget: string;
  deadline: string;
  message: string;
  status: InquiryStatus;
  admin_note: string;
  created_at: string;
  updated_at: string;
};

export type InquiryWithContext = Inquiry & {
  category_name: string | null;
  category_slug: string | null;
  product_name: string | null;
  product_slug: string | null;
};

export type AdminDashboardStats = {
  revenueCents: number;
  orderCount: number;
  openOrderCount: number;
  productCount: number;
  publishedCount: number;
  lowStockCount: number;
  customerCount: number;
  inquiryCount: number;
  newInquiryCount: number;
};
