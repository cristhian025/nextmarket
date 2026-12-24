import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDownUp, ArrowLeft, ArrowRight, Check, ChevronDown, Heart, Menu, Minus,
  Plus, Search, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles, UserRound,
  X, Trash2, LogOut, PackageCheck, Info
} from 'lucide-react';
import './styles.css';

const API = 'https://dummyjson.com';
const SHIPPING_THRESHOLD = 50;

// DummyJSON no tiene una categoría real de electrodomésticos o línea blanca.
// El grupo Hogar y cocina utiliza las categorías disponibles de hogar y cocina.
const GROUPS = [
  { id: 'hogar', label: 'Hogar y cocina', eyebrow: 'Pequeños detalles, grandes cambios', categories: ['kitchen-accessories', 'furniture', 'home-decoration'], note: 'Cocina, muebles y decoración' },
  { id: 'tecnologia', label: 'Tecnología', eyebrow: 'Actualiza tu día a día', categories: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'], note: 'Teléfonos móviles, computadoras y accesorios' },
  { id: 'moda', label: 'Ropa y moda', eyebrow: 'Elige tu próximo favorito', categories: ['mens-shirts', 'womens-dresses', 'tops', 'mens-shoes', 'womens-shoes', 'mens-watches', 'womens-watches', 'womens-bags', 'womens-jewellery', 'sunglasses'], note: 'Prendas y accesorios' },
  { id: 'deporte', label: 'Deportes', eyebrow: 'Prepárate para moverte', categories: ['sports-accessories'], note: 'Accesorios para actividad y deporte' },
  { id: 'belleza', label: 'Belleza', eyebrow: 'Tu rutina, a tu manera', categories: ['beauty'], note: 'Maquillaje y belleza' },
  { id: 'cuidado', label: 'Cuidado personal', eyebrow: 'Un momento para ti', categories: ['skin-care', 'fragrances'], note: 'Fragancias y cuidado de la piel' },
];

const CATEGORY_NAMES = {
  beauty: 'Belleza', fragrances: 'Fragancias', furniture: 'Muebles', groceries: 'Supermercado',
  'home-decoration': 'Decoración', 'kitchen-accessories': 'Cocina', laptops: 'Computadoras portátiles',
  'mens-shirts': 'Camisas', 'mens-shoes': 'Calzado para hombre', 'mens-watches': 'Relojes para hombre',
  'mobile-accessories': 'Accesorios tecnológicos', motorcycle: 'Motocicletas', 'skin-care': 'Cuidado de la piel',
  smartphones: 'Teléfonos móviles', 'sports-accessories': 'Accesorios deportivos', sunglasses: 'Gafas de sol',
  tablets: 'Tabletas', tops: 'Camisetas y tops', vehicle: 'Vehículos', 'womens-bags': 'Bolsos',
  'womens-dresses': 'Vestidos', 'womens-jewellery': 'Joyería', 'womens-shoes': 'Calzado para mujer',
  'womens-watches': 'Relojes para mujer',
};

const money = (value) => new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'USD' }).format(Number(value || 0));
const categoryName = (slug) => CATEGORY_NAMES[slug] || String(slug || '').replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const discountedPrice = (product) => Number(product.price || 0);
const originalPrice = (product) => product.discountPercentage > 0 ? product.price / (1 - product.discountPercentage / 100) : product.price;
const readStore = (key, fallback) => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
};
const userKey = (user) => user ? `nexmarket_wishlist_${user.id}` : null;

function App() {
  const [products, setProducts] = useState([]);
  const [apiCategories, setApiCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [activeGroup, setActiveGroup] = useState('todos');
  const [activeCategory, setActiveCategory] = useState('todas');
  const [query, setQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('discount');
  const [catalogMode, setCatalogMode] = useState(false);
  const [slide, setSlide] = useState(0);
  const [user, setUser] = useState(() => readStore('nexmarket_demo_user', null));
  const [wishlist, setWishlist] = useState([]);
  const [wishlistOwner, setWishlistOwner] = useState(null);
  const [cart, setCart] = useState(() => readStore('nexmarket_cart', []));
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authMessage, setAuthMessage] = useState('');
  const [pendingWishlist, setPendingWishlist] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setApiError('');
      try {
        // limit=0 recupera el catálogo completo; las ofertas por grupo se calculan sobre todos los resultados.
        const [productsResponse, categoriesResponse] = await Promise.all([
          fetch(`${API}/products?limit=0`), fetch(`${API}/products/categories`),
        ]);
        if (!productsResponse.ok || !categoriesResponse.ok) throw new Error('La API no respondió correctamente.');
        const [productData, categoryData] = await Promise.all([productsResponse.json(), categoriesResponse.json()]);
        if (!alive) return;
        setProducts(Array.isArray(productData.products) ? productData.products : []);
        setApiCategories(Array.isArray(categoryData) ? categoryData.map((c) => typeof c === 'string' ? c : c.slug) : []);
      } catch (error) {
        if (alive) setApiError('No se pudo conectar con DummyJSON. Revisa tu conexión e inténtalo de nuevo.');
      } finally { if (alive) setLoading(false); }
    }
    load();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!user) { setWishlist([]); setWishlistOwner(null); return; }
    const saved = readStore(userKey(user), []);
    const next = pendingWishlist && !saved.includes(pendingWishlist) ? [...saved, pendingWishlist] : saved;
    setWishlist(next);
    setWishlistOwner(user.id);
    if (pendingWishlist) setPendingWishlist(null);
  }, [user]);
  useEffect(() => { localStorage.setItem('nexmarket_cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    if (!user || wishlistOwner !== user.id) return;
    localStorage.setItem(userKey(user), JSON.stringify(wishlist));
  }, [wishlist, user, wishlistOwner]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!accountMenuOpen) return undefined;
    function handleOutsideClick(event) {
      if (!accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false);
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountMenuOpen]);
  useEffect(() => {
    const timer = setInterval(() => setSlide((current) => (current + 1) % 3), 6500);
    return () => clearInterval(timer);
  }, []);

  const groupProducts = (group) => products.filter((p) => group.categories.includes(p.category));
  const topDeals = (group) => groupProducts(group).slice().sort((a, b) => b.discountPercentage - a.discountPercentage).slice(0, 5);
  const filteredProducts = useMemo(() => {
    let list = products.slice();
    if (activeGroup === 'ofertas') list = list.filter((p) => p.discountPercentage >= 10);
    else if (activeGroup !== 'todos') {
      const group = GROUPS.find((item) => item.id === activeGroup);
      list = group ? list.filter((p) => group.categories.includes(p.category)) : list;
    }
    if (activeCategory !== 'todas') list = list.filter((p) => p.category === activeCategory);
    if (query.trim()) {
      const normalized = query.trim().toLocaleLowerCase();
      list = list.filter((p) => `${p.title} ${p.description} ${p.brand || ''} ${categoryName(p.category)}`.toLocaleLowerCase().includes(normalized));
    }
    if (minPrice !== '' && Number.isFinite(Number(minPrice))) list = list.filter((p) => p.price >= Number(minPrice));
    if (maxPrice !== '' && Number.isFinite(Number(maxPrice))) list = list.filter((p) => p.price <= Number(maxPrice));
    if (sort === 'discount') list.sort((a, b) => b.discountPercentage - a.discountPercentage);
    if (sort === 'price-low') list.sort((a, b) => a.price - b.price);
    if (sort === 'price-high') list.sort((a, b) => b.price - a.price);
    if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
    if (sort === 'name') list.sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [products, activeGroup, activeCategory, query, minPrice, maxPrice, sort]);

  const availableCategories = useMemo(() => {
    let list = products;
    if (activeGroup === 'ofertas') list = list.filter((p) => p.discountPercentage >= 10);
    else if (activeGroup !== 'todos') {
      const group = GROUPS.find((item) => item.id === activeGroup);
      if (group) list = list.filter((p) => group.categories.includes(p.category));
    }
    return [...new Set(list.map((p) => p.category))].sort();
  }, [products, activeGroup]);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartSubtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));
  const heroProducts = useMemo(() => {
    const categories = slide === 1 ? GROUPS[0].categories : slide === 2 ? GROUPS[1].categories : null;
    return products
      .filter((product) => !categories || categories.includes(product.category))
      .slice()
      .sort((a, b) => b.discountPercentage - a.discountPercentage)
      .slice(0, 3);
  }, [products, slide]);

  function scrollToCatalog() {
    setCatalogMode(true);
    window.setTimeout(() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  }
  function chooseGroup(groupId, showCatalog = true) {
    setActiveGroup(groupId);
    setActiveCategory('todas');
    setCatalogMode(showCatalog);
    setMobileNavOpen(false);
    if (showCatalog) window.setTimeout(() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  }
  function clearFilters() {
    setActiveGroup('todos'); setActiveCategory('todas'); setQuery(''); setMinPrice(''); setMaxPrice(''); setSort('discount');
  }
  function addToCart(product, quantity = 1) {
    const amount = Math.max(1, Math.floor(Number(quantity) || 1));
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      return existing ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + amount } : item)
        : [...current, { id: product.id, title: product.title, price: product.price, thumbnail: product.thumbnail, quantity: amount }];
    });
    setToast(amount === 1 ? 'Producto agregado al carrito' : `${amount} unidades agregadas al carrito`);
  }
  function updateQuantity(id, delta) {
    setCart((current) => current.map((item) => item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item));
  }
  function toggleWishlist(product) {
    if (!user) {
      setPendingWishlist(product.id); setAuthMode('login'); setAuthMessage('Inicia sesión o crea una cuenta de demostración para guardar favoritos.'); setAuthOpen(true); return;
    }
    const alreadySaved = wishlist.includes(product.id);
    setWishlist((current) => alreadySaved ? current.filter((id) => id !== product.id) : [...current, product.id]);
    setToast(alreadySaved ? 'Producto eliminado de favoritos' : 'Producto guardado en favoritos');
  }
  function submitAuth(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') || '').trim().toLowerCase();
    const password = String(data.get('password') || '');
    const name = String(data.get('name') || '').trim();
    if (!email || !password || (authMode === 'register' && !name)) { setAuthMessage('Completa todos los campos para continuar.'); return; }
    const accounts = readStore('nexmarket_demo_accounts', []);
    if (authMode === 'register') {
      if (accounts.some((account) => account.email === email)) { setAuthMessage('Ya existe una cuenta de demostración con ese correo. Inicia sesión.'); return; }
      const account = { id: `demo_${Date.now()}`, name, email, password };
      localStorage.setItem('nexmarket_demo_accounts', JSON.stringify([...accounts, account]));
      const session = { id: account.id, name: account.name, email: account.email };
      localStorage.setItem('nexmarket_demo_user', JSON.stringify(session)); setUser(session);
      setAuthOpen(false); setAuthMessage(''); setToast('Cuenta de demostración creada');
      return;
    }
    const account = accounts.find((item) => item.email === email && item.password === password);
    if (!account) { setAuthMessage('No encontramos esa cuenta de demostración. Regístrate o inténtalo con los datos que utilizaste al crearla.'); return; }
    const session = { id: account.id, name: account.name, email: account.email };
    localStorage.setItem('nexmarket_demo_user', JSON.stringify(session)); setUser(session);
    setAuthOpen(false); setAuthMessage(''); setToast('Sesión de demostración iniciada');
  }
  function logout() {
    localStorage.removeItem('nexmarket_demo_user'); setUser(null); setWishlist([]); setWishlistOpen(false); setAccountMenuOpen(false); setToast('Sesión cerrada');
  }
  function showAccount() {
    if (user) { setWishlistOpen(true); return; }
    setAuthMode('login'); setAuthMessage(''); setAuthOpen(true);
  }

  return <div className="min-h-screen bg-paper text-ink">
    <div className="demo-ribbon"><Info size={13} /> DEMOSTRACIÓN · Sin compras reales ni pagos</div>
    <header className="site-header">
      <div className="header-main shell">
        <button className="mobile-menu icon-button" aria-label="Abrir navegación" onClick={() => setMobileNavOpen(!mobileNavOpen)}><Menu size={21} /></button>
        
          <button class="flex items-center gap-2.5 shrink-0 group focus:outline-none" onClick={() => { clearFilters(); setCatalogMode(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label="NexMarket, inicio">
            <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#10b981] to-[#059669] flex items-center justify-center shadow-lg shadow-emerald-950/40 group-hover:scale-105 transition-transform">
              <svg class="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>
              </svg>
            </div>
            <span class="font-display font-extrabold text-xl sm:text-2xl tracking-tight">
              Nex<span class="text-[#10b981]">Market</span>
            </span>
          </button>

        <div className="search-box"><Search size={18} /><input value={query} onChange={(e) => { setQuery(e.target.value); setCatalogMode(true); }} onFocus={() => setCatalogMode(true)} placeholder="¿Qué estás buscando?" aria-label="Buscar productos" /><kbd>↵</kbd></div>
        <div className="header-actions">
          <div className="account-menu-wrap" ref={accountMenuRef}>
            <button className="account-action" onClick={() => user ? setAccountMenuOpen((open) => !open) : showAccount()} aria-controls={user && accountMenuOpen ? 'account-dropdown' : undefined} aria-expanded={user ? accountMenuOpen : undefined}>
              <span className="round-icon"><UserRound size={18} /></span>
              <span className="account-data">{user ? `Hola, ${user.name.split(' ')[0]}` : 'Mi cuenta'}<small>{user ? 'Cuenta de demostración' : 'Ingresar'}</small></span>
              {user && <ChevronDown size={14} />}
            </button>
            {user && accountMenuOpen && <div id="account-dropdown" className="account-dropdown" role="group" aria-label="Opciones de cuenta">
              <div className="account-dropdown-user"><strong>{user ? `Hola, ${user.name.split(' ')[0]}` : 'Mi cuenta'}</strong><span>{user ? 'Cuenta de demostración' : 'Ingresar'}</span></div>
              <button onClick={() => { setWishlistOpen(true); setAccountMenuOpen(false); }}><Heart size={16}/>Ver favoritos</button>
              <button onClick={logout}><LogOut size={16}/>Cerrar sesión</button>
            </div>}
          </div>
          <button className="cart-action" onClick={() => setCartOpen(true)}><span className="cart-icon"><ShoppingBag size={20} /><b>{cartCount}</b></span><span>Carrito<small>{money(cartSubtotal)}</small></span></button>
        </div>
      </div>
      <nav className={`category-nav ${mobileNavOpen ? 'mobile-open' : ''}`} aria-label="Categorías principales"><div className="shell nav-inner">
        <button className={`nav-link ${activeGroup === 'todos' ? 'selected' : ''}`} onClick={() => chooseGroup('todos')}>Todo</button>
        {GROUPS.map((group) => <button key={group.id} className={`nav-link ${activeGroup === group.id ? 'selected' : ''}`} onClick={() => chooseGroup(group.id)}>{group.label}</button>)}
        <button className={`nav-link nav-deals ${activeGroup === 'ofertas' ? 'selected' : ''}`} onClick={() => { setActiveGroup('ofertas'); setActiveCategory('todas'); setSort('discount'); setMinPrice(''); setMaxPrice(''); setCatalogMode(true); scrollToCatalog(); }}>Ofertas</button>
      </div></nav>
    </header>

    <main>
      {!catalogMode && <>
      <section className="hero" aria-label="Destacados">
        <div className={`hero-panel hero-slide-${slide}`}>
          <div className="hero-copy">
            <h1>{['Descuentos de <br/>hasta un 20%', 
              'Renueva tu hogar <br/>y recíbelo en casa.', 
              'Teléfonos, computadoras y accesorios al mejor precio.'][slide].split('<br/>').map((line, i) => <React.Fragment key={line}>{i > 0 && <br />}{line}</React.Fragment>)}
            </h1>
            <p className="hero-subtitle">{['Explora productos con envío rápido, compra protegida y excelentes descuentos.', 
              'Electrodomésticos, decoración, cocina y más, con garantía oficial y devoluciones sin costo.', 
              'Elige con base en las opiniones de clientes y el respaldo de NexMarket.'][slide].split('<br/>').map((line, i) => <React.Fragment key={line}>{i > 0 && <br />}{line}</React.Fragment>)}
            </p>

            <button className="button-dark" onClick={() => { chooseGroup('todos'); setSort('discount'); }}>Explorar productos <ArrowRight size={16} /></button>
          </div>
          <div className="hero-art" aria-label="Productos destacados">
            {heroProducts.length ? <>
              <button className="hero-product-card hero-product-main" onClick={() => setDetailProduct(heroProducts[0])} aria-label={`Ver ${heroProducts[0].title}`}>
                <span className="hero-card-badge">OFERTA DESTACADA</span>
                <span className="hero-card-discount">-{Math.round(heroProducts[0].discountPercentage)}%</span>
                <span className="hero-card-image"><img src={heroProducts[0].thumbnail} alt="" /></span>
                <span className="hero-card-info"><small>{categoryName(heroProducts[0].category)}</small><strong>{heroProducts[0].title}</strong><span>{money(heroProducts[0].price)}</span></span>
              </button>
              <div className="hero-product-stack">{heroProducts.slice(1).map((product) =>
                <button className="hero-product-card hero-product-mini" key={product.id} onClick={() => setDetailProduct(product)} aria-label={`Ver ${product.title}`}>
                  <span className="hero-mini-image"><img src={product.thumbnail} alt="" /></span>
                  <span className="hero-mini-info"><small>{categoryName(product.category)}</small><strong>{product.title}</strong><span>-{Math.round(product.discountPercentage)}% <i>·</i> {money(product.price)}</span></span>
                </button>
              )}</div>
            </> : <div className="hero-products-loading"><span>Preparando ofertas destacadas</span></div>}
          </div>
          <div className="hero-controls"><button aria-label="Anterior" onClick={() => setSlide((slide + 2) % 3)}><ArrowLeft size={16} /></button><div className="hero-dots">{[0,1,2].map((n) => <button key={n} className={slide === n ? 'active' : ''} onClick={() => setSlide(n)} aria-label={`Ir a diapositiva ${n + 1}`} />)}</div><button aria-label="Siguiente" onClick={() => setSlide((slide + 1) % 3)}><ArrowRight size={16} /></button></div>
        </div>
        <div className="hero-side"><div className="side-note"><span className="side-number">01</span><div><strong>Elige con calma</strong><p>Explora por categoría y encuentra lo que se adapta a ti.</p></div><ArrowDownUp size={18} /></div><div className="side-note side-note-bottom"><span className="side-number">02</span><div><strong>Todo en un solo lugar</strong><p>Prueba la experiencia completa con favoritos y carrito.</p></div><ShoppingBag size={18} /></div></div>
      </section>

      <section className="deals-area">
        <div className="shell">
          <div className="section-heading"><div><h2>Ofertas por categoría<span className="heading-period">.</span></h2><p className="section-description">Descubre descuentos en todas las categorías.</p></div><button className="text-link" onClick={() => { clearFilters(); setCatalogMode(true); scrollToCatalog(); }}>Ver todo el catálogo <ArrowRight size={16} /></button></div>
          {loading ? <div className="loading-row">Preparando productos de DummyJSON…</div> : apiError ? <div className="error-box"><p>{apiError}</p><button className="button-dark" onClick={() => window.location.reload()}>Intentar de nuevo</button></div> : <div className="deals-sections">{GROUPS.map((group, index) => {
            const deals = topDeals(group);
            return <section className="deal-group" key={group.id}><div className="deal-heading"><div><h3>{group.label}</h3><p>{group.eyebrow}</p></div><button className="view-all" onClick={() => chooseGroup(group.id)}>Ver todo <ArrowRight size={15} /></button></div>
              {deals.length ? <div className="product-row">{deals.map((product) => <ProductCard key={product.id} product={product} isSaved={wishlist.includes(product.id)} onWishlist={toggleWishlist} onAdd={addToCart} onOpen={setDetailProduct} />)}</div> : <p className="muted empty-group">No hay productos disponibles para esta categoría.</p>}
            </section>;
          })}</div>}
        </div>
      </section>

      </>}

      {catalogMode && <section id="catalogo" className={`catalog-area ${catalogMode ? 'catalog-highlight' : ''}`}>
        <div className="shell"><div className="section-heading catalog-heading"><div><p className="eyebrow">EXPLORA TODAS LAS OPCIONES</p><h2>{activeGroup === 'ofertas' ? 'Ofertas' : activeGroup === 'todos' ? 'Explora el catálogo' : GROUPS.find((g) => g.id === activeGroup)?.label || 'Explora el catálogo'}<span className="heading-period">.</span></h2><p className="section-description">Filtra por categoría y precio para encontrar lo que buscas.</p></div><span className="result-count">{loading ? 'Cargando…' : `${filteredProducts.length} productos`}</span></div>
          <div className="catalog-layout"><aside className="filters-panel"><div className="filter-title"><SlidersHorizontal size={17} /><strong>Filtrar resultados</strong></div><div className="filter-block"><label htmlFor="category-filter">Categoría</label><div className="select-wrap"><select id="category-filter" value={activeCategory} onChange={(e) => setActiveCategory(e.target.value)}><option value="todas">Todas las categorías</option>{availableCategories.map((slug) => <option key={slug} value={slug}>{categoryName(slug)}</option>)}</select><ChevronDown size={15} /></div></div><div className="filter-block"><label>Rango de precio (USD)</label><div className="price-inputs"><label><span>Mín.</span><input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="0" /></label><span className="price-dash">—</span><label><span>Máx.</span><input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Sin límite" /></label></div>          {minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice) && <p className="field-error">El precio mínimo no puede superar al máximo.</p>}</div><div className="filter-block"><label htmlFor="sort-filter">Ordenar por</label><div className="select-wrap"><select id="sort-filter" value={sort} onChange={(e) => setSort(e.target.value)}><option value="discount">Mayor descuento</option><option value="price-low">Menor precio</option><option value="price-high">Mayor precio</option><option value="rating">Mejor valoración</option><option value="name">Nombre A–Z</option></select><ChevronDown size={15} /></div></div><button className="clear-filters" onClick={clearFilters}>Limpiar filtros</button></aside>
            <div className="catalog-results">{loading ? <div className="loading-row">Cargando catálogo…</div> : apiError ? <div className="empty-state"><PackageCheck size={28} /><strong>Catálogo no disponible</strong><p>{apiError}</p></div> : filteredProducts.length === 0 ? <div className="empty-state"><Search size={28} /><strong>No encontramos productos</strong><p>Prueba con otros filtros o con una búsqueda diferente.</p><button className="text-link" onClick={clearFilters}>Limpiar filtros <ArrowRight size={15} /></button></div> : <div className="catalog-grid">{filteredProducts.map((product) => <ProductCard key={product.id} product={product} isSaved={wishlist.includes(product.id)} onWishlist={toggleWishlist} onAdd={addToCart} onOpen={setDetailProduct} />)}</div>}</div>
          </div>
        </div>
      </section>}
    </main>

    <footer className="site-footer"><div className="shell footer-main"><div className="footer-brand">
      <div class="flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-[#10b981] to-[#059669] flex items-center justify-center">
          <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>
          </svg>
        </div>
        <span class="font-display font-extrabold text-xl text-white">Nex<span class="text-[#10b981]">Market</span></span>
      </div>
      <p>Una tienda en línea de muestra para explorar una experiencia de compra digital.</p></div><div className="footer-column"><strong>Explora</strong><button onClick={() => chooseGroup('todos')}>Todos los productos</button>{GROUPS.slice(0,3).map((group) => <button key={group.id} onClick={() => chooseGroup(group.id)}>{group.label}</button>)}</div><div className="footer-column"><strong>Tu espacio</strong><button onClick={() => { if (!user) showAccount(); else setWishlistOpen(true); }}>Favoritos</button><button onClick={() => setCartOpen(true)}>Carrito</button></div></div><div className="shell footer-bottom"><span>© 2026 NexMarket · Demostración</span></div></footer>

    {toast && <div className="toast-message"><Check size={16} />{toast}</div>}

    {authOpen && <Modal onClose={() => { setAuthOpen(false); setPendingWishlist(null); }} title={authMode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta de demostración'} subtitle="Esta cuenta solo sirve para probar la experiencia."><form className="auth-form" onSubmit={submitAuth}>{authMode === 'register' && <label>Nombre completo<input name="name" autoComplete="name" placeholder="Tu nombre" required /></label>}<label>Correo electrónico<input type="email" name="email" autoComplete="email" placeholder="correo@ejemplo.com" required /></label><label>Contraseña<input type="password" name="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} placeholder="Ingresa una contraseña de prueba" required /></label>{authMessage && <p className="auth-message">{authMessage}</p>}<button className="button-dark full-button" type="submit">{authMode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'} <ArrowRight size={16} /></button><p className="auth-switch">{authMode === 'login' ? '¿Todavía no tienes cuenta?' : '¿Ya tienes una cuenta?'} <button type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthMessage(''); }}>{authMode === 'login' ? 'Regístrate' : 'Inicia sesión'}</button></p><p className="auth-warning">La contraseña se guarda solo en este navegador. No uses una contraseña personal.</p></form></Modal>}

    {cartOpen && <Drawer title="Tu carrito" subtitle={`${cartCount} ${cartCount === 1 ? 'producto' : 'productos'} · pedido de muestra`} onClose={() => setCartOpen(false)}>{cart.length === 0 ? <div className="drawer-empty"><ShoppingBag size={30} /><strong>Tu carrito está vacío</strong><p>Agrega productos para ver el resumen de tu pedido.</p><button className="button-dark" onClick={() => { setCartOpen(false); scrollToCatalog(); }}>Explorar productos</button></div> : <><div className="drawer-items">{cart.map((item) => <div className="cart-line" key={item.id}><img src={item.thumbnail} alt=""/><div className="cart-line-copy"><strong>{item.title}</strong><span>{money(item.price)}</span><div className="quantity-control"><button onClick={() => updateQuantity(item.id, -1)} aria-label="Restar uno" disabled={item.quantity <= 1}><Minus size={13}/></button><span>{item.quantity}</span><button onClick={() => updateQuantity(item.id, 1)} aria-label="Sumar uno"><Plus size={13}/></button></div></div><button className="remove-item" onClick={() => setCart((current) => current.filter((p) => p.id !== item.id))} aria-label={`Eliminar ${item.title}`}><Trash2 size={16}/></button></div>)}</div><div className="shipping-panel"><div className="shipping-label"><PackageCheck size={16}/><strong>{cartSubtotal >= SHIPPING_THRESHOLD ? 'Envío gratis en esta demostración' : `Añade ${money(SHIPPING_THRESHOLD - cartSubtotal)} más para obtener envío gratis`}</strong></div><div className="shipping-track"><span style={{ width: `${Math.min(100, cartSubtotal / SHIPPING_THRESHOLD * 100)}%` }}/></div><small>Importe mínimo ilustrativo: {money(SHIPPING_THRESHOLD)}. El cálculo se realiza únicamente en el carrito.</small></div><div className="cart-summary"><div><span>Subtotal</span><strong>{money(cartSubtotal)}</strong></div><div><span>Envío</span><strong>{cartSubtotal >= SHIPPING_THRESHOLD ? 'Gratis' : 'Por calcular'}</strong></div><div className="cart-total"><span>Total estimado</span><strong>{money(cartSubtotal)}</strong></div><button className="button-dark full-button" onClick={() => { setCart([]); setCartOpen(false); setToast('Finalización simulada: no se realizó ninguna compra'); }}>Finalizar compra <ArrowRight size={16}/></button><p className="checkout-note">No se envía ningún pedido ni se procesa ningún pago real.</p></div></>}</Drawer>}

    {wishlistOpen && <Drawer title="Tus favoritos" subtitle={user ? `Guardados en la cuenta de demostración de ${user.name}` : 'Tus productos guardados'} onClose={() => setWishlistOpen(false)}>{!user ? <div className="drawer-empty"><Heart size={30}/><strong>Inicia sesión para ver tus favoritos</strong><button className="button-dark" onClick={() => { setWishlistOpen(false); showAccount(); }}>Iniciar sesión</button></div> : wishlistProducts.length === 0 ? <div className="drawer-empty"><Heart size={30}/><strong>Aún no has guardado favoritos</strong><p>Selecciona el ícono de corazón en cualquier producto para guardarlo aquí.</p><button className="button-dark" onClick={() => { setWishlistOpen(false); scrollToCatalog(); }}>Explorar productos</button></div> : <div className="wishlist-list">{wishlistProducts.map((product) => <div className="wishlist-line" key={product.id}><img src={product.thumbnail} alt=""/><div><strong>{product.title}</strong><span>{money(product.price)}</span><button onClick={() => { addToCart(product); }}>Agregar al carrito</button></div><button className="remove-item" aria-label="Quitar de favoritos" onClick={() => setWishlist((current) => current.filter((id) => id !== product.id))}><X size={17}/></button></div>)}</div>}</Drawer>}

    {detailProduct && <ProductDetailModal key={detailProduct.id} product={detailProduct} isSaved={wishlist.includes(detailProduct.id)} onWishlist={toggleWishlist} onAdd={addToCart} onClose={() => setDetailProduct(null)} />}
  </div>;
}

function ProductCard({ product, isSaved, onWishlist, onAdd, onOpen }) {
  const rating = Math.min(5, Math.max(0, Number(product.rating) || 0));

  return <article className="product-card"><button className="product-image" onClick={() => onOpen(product)} aria-label={`Ver ${product.title}`}><img src={product.thumbnail || 'https://placehold.co/400x400/f1f1ed/666?text=NexMarket'} alt={product.title} loading="lazy" onError={(e) => { e.currentTarget.src = 'https://placehold.co/400x400/f1f1ed/666?text=NexMarket'; }}/><span className="discount-pill">-{Math.round(product.discountPercentage)}%</span></button><button className={`heart-button ${isSaved ? 'saved' : ''}`} aria-label={isSaved ? 'Quitar de favoritos' : 'Guardar en favoritos'} onClick={() => onWishlist(product)}><Heart size={17} fill={isSaved ? 'currentColor' : 'none'}/></button><div className="product-info"><span className="product-category">{categoryName(product.category)}</span><button className="product-name" onClick={() => onOpen(product)}>{product.title}</button><div className="product-rating"><RatingStars rating={rating} label={`Calificación ${rating.toFixed(1)} de 5`}/><span className="rating-value">{rating.toFixed(1)}</span></div><div className="product-bottom"><div><strong className="product-price">{money(discountedPrice(product))}</strong><del>{money(originalPrice(product))}</del></div><button className="add-button" onClick={() => onAdd(product)} aria-label={`Agregar ${product.title} al carrito`}><Plus size={19}/></button></div></div></article>;
}

function ProductDetailModal({ product, isSaved, onWishlist, onAdd, onClose }) {
  const images = Array.isArray(product.images) && product.images.length
    ? product.images.filter(Boolean)
    : [product.thumbnail].filter(Boolean);
  const [activeImage, setActiveImage] = useState(images[0] || '');
  const [quantity, setQuantity] = useState(1);
  const rating = Math.min(5, Math.max(0, Number(product.rating) || 0));
  const reviews = Array.isArray(product.reviews) ? product.reviews : [];
  const stock = Math.max(0, Number(product.stock) || 0);
  const warranty = String(product.warrantyInformation || '').trim();
  const hasWarranty = warranty && !/^(no warranty|sin garantía)/i.test(warranty);

  function addSelectedQuantity() {
    onAdd(product, quantity);
    onClose();
  }

  return <Modal title="Detalle del producto" onClose={onClose} wide>
    <div className="product-detail-content">
      <div className="detail-layout">
        <div className="detail-gallery">
          <div className="detail-image"><img src={activeImage || product.thumbnail} alt={product.title}/></div>
          {images.length > 1 && <div className="detail-thumbnails" aria-label="Imágenes del producto">
            {images.map((image, index) => <button key={`${image}-${index}`} type="button" className={`detail-thumbnail ${image === activeImage ? 'selected' : ''}`} onClick={() => setActiveImage(image)} aria-label={`Ver imagen ${index + 1} de ${product.title}`} aria-pressed={image === activeImage}>
              <img src={image} alt=""/>
            </button>)}
          </div>}
        </div>
        <div className="detail-copy">
          <div className="detail-product-meta"><span className="detail-category">{categoryName(product.category)}</span>{product.brand && <span className="detail-brand">{product.brand}</span>}</div>
          <h2 className="detail-product-title">{product.title}</h2>
          <span className="discount-pill">-{Math.round(product.discountPercentage)}% descuento</span>
          <div className="detail-price">{money(discountedPrice(product))}</div>
          {product.discountPercentage > 0 && <div className="detail-old-price">Antes {money(originalPrice(product))}</div>}
          <div className="detail-rating-summary">
            <RatingStars rating={rating} label={`Calificación ${rating.toFixed(1)} de 5`}/>
            <strong>{rating.toFixed(1)}</strong>
            <span>{reviews.length} {reviews.length === 1 ? 'reseña' : 'reseñas'}</span>
          </div>
          <p className="detail-description">{product.description}</p>
          <div className="detail-product-facts">
            <div className="detail-stock">{stock > 0 ? `${stock} unidades disponibles` : 'Sin stock disponible'}</div>
            {hasWarranty && <div className="detail-warranty"><PackageCheck size={16}/><span>Garantía: {warranty}</span></div>}
          </div>
          <div className="detail-quantity">
            <span>Cantidad</span>
            <div className="detail-quantity-control" role="group" aria-label="Seleccionar cantidad">
              <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} disabled={quantity <= 1} aria-label="Restar cantidad"><Minus size={15}/></button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" onClick={() => setQuantity((current) => current + 1)} aria-label="Sumar cantidad"><Plus size={15}/></button>
            </div>
          </div>
          <div className="detail-actions">
            <button className="button-dark" onClick={addSelectedQuantity} disabled={stock === 0}>{stock === 0 ? 'Sin stock' : <>Agregar al carrito <Plus size={16}/></>}</button>
            <button className={`save-detail ${isSaved ? 'saved' : ''}`} onClick={() => onWishlist(product)}><Heart size={17} fill={isSaved ? 'currentColor' : 'none'}/>{isSaved ? 'Guardado' : 'Guardar'}</button>
          </div>
        </div>
      </div>
      <section className="detail-reviews" aria-label="Opiniones de compradores">
        <div className="detail-reviews-heading"><h3>Opiniones de compradores</h3><span>{reviews.length} {reviews.length === 1 ? 'opinión' : 'opiniones'}</span></div>
        {reviews.length ? <div className="detail-review-list">{reviews.map((review, index) => {
          const reviewRating = Math.min(5, Math.max(0, Number(review.rating) || 0));
          return <article className="detail-review" key={`${review.reviewerEmail || review.reviewerName || 'review'}-${index}`}>
            <div className="detail-review-heading"><strong>{review.reviewerName || 'Comprador'}</strong><RatingStars rating={reviewRating} label={`Calificación ${reviewRating.toFixed(1)} de 5`}/></div>
            <p>{review.comment}</p>
          </article>;
        })}</div> : <p className="detail-no-reviews">Aún no hay opiniones para este producto.</p>}
      </section>
    </div>
  </Modal>;
}

function RatingStars({ rating, label }) {
  const normalizedRating = Math.round(Math.min(5, Math.max(0, Number(rating) || 0)) * 2) / 2;
  const fullStars = Math.floor(normalizedRating);
  const hasHalfStar = normalizedRating - fullStars === 0.5;

  return <span className="rating-stars" role="img" aria-label={label}>{Array.from({ length: 5 }, (_, index) => <span key={index} className={`rating-star ${index < fullStars ? 'filled' : index === fullStars && hasHalfStar ? 'half' : ''}`} aria-hidden="true">★</span>)}</span>;
}

function Modal({ title, subtitle, onClose, wide = false, children }) {
  return <div className="overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className={`modal-card ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={19}/></button></div>{children}</section></div>;
}
function Drawer({ title, subtitle, onClose, children }) {
  return <div className="drawer-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><aside className="drawer" role="dialog" aria-modal="true" aria-label={title}><div className="drawer-heading"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={19}/></button></div>{children}</aside></div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
