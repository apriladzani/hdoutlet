// OpenAPI 3.0 specification for the HD Fried Chicken Laporan Harian Outlet API.
// Served by server.ts at /api-docs (Swagger UI) and /api-docs.json (raw spec).

const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', example: 1 },
  description: 'ID data',
};

const json = (schema: any) => ({ 'application/json': { schema } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const arrayOf = (name: string) => ({ type: 'array', items: ref(name) });

const errorResponse = (description: string) => ({ description, content: json(ref('Error')) });
const deleteResponse = { description: 'Berhasil dihapus', content: json(ref('DeleteResult')) };

/**
 * Builds a standard CRUD path pair (collection + item) for a master resource.
 */
function crudPaths(opts: {
  path: string;
  tag: string;
  label: string;
  schema: string;
  inputSchema: string;
  listQuery?: any[];
}) {
  const { path, tag, label, schema, inputSchema, listQuery } = opts;
  return {
    [path]: {
      get: {
        tags: [tag],
        summary: `Daftar ${label}`,
        parameters: listQuery ?? [],
        responses: {
          200: { description: 'OK', content: json(arrayOf(schema)) },
          500: errorResponse('Server error'),
        },
      },
      post: {
        tags: [tag],
        summary: `Tambah ${label}`,
        requestBody: { required: true, content: json(ref(inputSchema)) },
        responses: {
          201: { description: 'Berhasil dibuat', content: json(ref(schema)) },
          400: errorResponse('Data tidak valid'),
        },
      },
    },
    [`${path}/{id}`]: {
      put: {
        tags: [tag],
        summary: `Ubah ${label}`,
        parameters: [idParam],
        requestBody: { required: true, content: json(ref(inputSchema)) },
        responses: {
          200: { description: 'Berhasil diperbarui', content: json(ref(schema)) },
          400: errorResponse('Data tidak valid'),
          404: errorResponse('Data tidak ditemukan'),
        },
      },
      delete: {
        tags: [tag],
        summary: `Hapus ${label}`,
        parameters: [idParam],
        responses: {
          200: deleteResponse,
          404: errorResponse('Data tidak ditemukan'),
          500: errorResponse('Server error'),
        },
      },
    },
  };
}

/** Removes `id` from an object schema to make an input (create/update) schema. */
function withoutId(schema: any) {
  const { id, ...properties } = schema.properties;
  return {
    ...schema,
    properties,
    required: (schema.required ?? []).filter((r: string) => r !== 'id'),
  };
}

const stockDataSchema = {
  type: 'object',
  description:
    'Data stok per item. Key mengikuti `key` di master stock items; nilai berupa string angka. Key tambahan diperbolehkan.',
  additionalProperties: true,
  properties: {
    ayam_mentah: { type: 'string', example: '10' },
    ayam_mentah_keterangan: { type: 'string' },
    masak_ayam_pb: { type: 'string', example: '2' },
    masak_ayam_pk: { type: 'string', example: '2' },
    kulit_mentah: { type: 'string', example: '1' },
    beras: { type: 'string', example: '3' },
    masak_nasi: { type: 'string' },
    goreng_ayam_pb: { type: 'string', example: '10' },
    goreng_ayam_pk: { type: 'string', example: '8' },
    goreng_kulit: { type: 'string', example: '5' },
    goreng_kulit_ck: { type: 'string' },
    nasi: { type: 'string', example: '36' },
    s_chili_oil: { type: 'string', example: '20' },
    s_geprek: { type: 'string', example: '20' },
    tosser_in: ref('TosserData'),
    tosser_out: ref('TosserData'),
  },
};

const outletSchema = {
  type: 'object',
  required: ['id', 'name', 'active'],
  properties: {
    id: { type: 'integer', example: 1 },
    name: { type: 'string', example: 'Cisalak' },
    address: { type: 'string', example: 'Jl. Raya Cisalak No. 1' },
    phone: { type: 'string', example: '081234567890' },
    active: { type: 'boolean', example: true },
    outlet_type: { type: 'string', enum: ['traditional', 'modern'] },
  },
};

const productIngredientSchema = {
  type: 'object',
  required: ['barang_id', 'qty'],
  properties: {
    barang_id: { type: 'integer', example: 1 },
    qty: { type: 'number', example: 1 },
    name: { type: 'string' },
    unit: { type: 'string' },
  },
};

const itemsCompositionSchema = {
  type: 'object',
  additionalProperties: { type: 'number' },
  properties: {
    pb: { type: 'number' },
    pk: { type: 'number' },
    nasi: { type: 'number' },
    kulit: { type: 'number' },
    kulit_ck: { type: 'number' },
  },
  example: { pb: 1, nasi: 1 },
};

const productSchema = {
  type: 'object',
  required: ['id', 'name', 'selling_price', 'active'],
  properties: {
    id: { type: 'integer', example: 102 },
    name: { type: 'string', example: 'Hemat 2' },
    selling_price: { type: 'number', example: 23000 },
    active: { type: 'boolean', example: true },
    outlet_type: { type: 'string', enum: ['traditional', 'modern', 'all'] },
    description: { type: 'string', example: '1 pb + 1 nasi' },
    barang_id: { type: 'integer', example: 1 },
    ingredients: { type: 'array', items: ref('ProductIngredient') },
    items_composition: ref('ItemsComposition'),
  },
};

const masterBarangSchema = {
  type: 'object',
  required: ['id', 'name', 'category', 'unit', 'active'],
  properties: {
    id: { type: 'integer', example: 1 },
    code: { type: 'string', example: 'BRG-PB' },
    name: { type: 'string', example: 'Ayam PB (Paha Bawah / Sayap)' },
    category: { type: 'string', enum: ['raw', 'ready', 'other'] },
    unit: { type: 'string', example: 'pcs' },
    description: { type: 'string' },
    active: { type: 'boolean', example: true },
  },
};

const stockItemSchema = {
  type: 'object',
  required: ['id', 'key', 'name', 'category', 'unit', 'active'],
  properties: {
    id: { type: 'integer', example: 1 },
    key: { type: 'string', example: 'ayam_mentah' },
    name: { type: 'string', example: 'Ayam Mentah' },
    category: { type: 'string', enum: ['raw', 'ready'] },
    unit: { type: 'string', example: 'kg' },
    default_value: { type: 'string' },
    active: { type: 'boolean', example: true },
    barang_id: { type: 'integer', example: 3 },
  },
};

const tosserItemSchema = {
  type: 'object',
  required: ['id', 'key', 'name', 'type', 'unit', 'active'],
  properties: {
    id: { type: 'integer', example: 1 },
    key: { type: 'string', example: 'goreng_ayam_pb' },
    name: { type: 'string', example: 'Goreng Ayam PB' },
    type: { type: 'string', enum: ['in', 'out', 'both'] },
    unit: { type: 'string', example: 'pcs' },
    active: { type: 'boolean', example: true },
    barang_id: { type: 'integer', example: 1 },
  },
};

const expenseCategorySchema = {
  type: 'object',
  required: ['id', 'key', 'name', 'active'],
  properties: {
    id: { type: 'integer', example: 2 },
    key: { type: 'string', example: 'galon' },
    name: { type: 'string', example: 'Air Galon' },
    default_amount: { type: 'number', example: 8000 },
    description: { type: 'string', example: 'Air minum & masak galon' },
    active: { type: 'boolean', example: true },
  },
};

const endingStockItemSchema = {
  type: 'object',
  required: ['id', 'key', 'name', 'unit', 'active'],
  properties: {
    id: { type: 'integer', example: 2 },
    key: { type: 'string', example: 'goreng_ayam_pb' },
    name: { type: 'string', example: 'Goreng Ayam PB' },
    unit: { type: 'string', example: 'pcs' },
    tolerance_note: { type: 'string', example: 'Maks 2 pcs batas wajar' },
    active: { type: 'boolean', example: true },
    barang_id: { type: 'integer', example: 1 },
  },
};

const reportFormSchema = {
  type: 'object',
  required: ['report_date', 'outlet_name', 'staff_name'],
  properties: {
    report_date: { type: 'string', format: 'date', example: '2026-11-10' },
    outlet_name: { type: 'string', example: 'Cisalak' },
    staff_name: { type: 'string', example: 'Budi' },
    stock: ref('StockData'),
    remaining_stock: ref('StockData'),
    sales: { type: 'array', items: ref('SaleItem') },
    expenses: ref('ExpenseData'),
    promo: { type: 'number', example: 0 },
    promo_note: { type: 'string' },
    payments: ref('PaymentData'),
    total_loss: { type: 'number' },
    loss_percentage: { type: 'number' },
    notes: { type: 'string', example: '' },
  },
};

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'HD Fried Chicken – Laporan Harian Outlet API',
    version: '1.0.0',
    description:
      'REST API untuk aplikasi laporan harian outlet HD Fried Chicken: pengaturan, outlet, produk, data master, dan laporan harian.\n\n' +
      'Semua request dan response menggunakan JSON. Error dikembalikan dalam format `{ "error": "pesan" }`.\n\n' +
      '## Autentikasi\n' +
      'Client eksternal wajib mengirim API key di header `X-API-Key: <key>` (atau `Authorization: Bearer <key>`).\n\n' +
      '- Scope **read**: hanya request `GET`.\n' +
      '- Scope **write**: semua method (`GET`, `POST`, `PUT`, `DELETE`).\n' +
      '- Tanpa key / key salah → `401`. Scope tidak cukup → `403`.\n' +
      '- `/api/health` tidak memerlukan key.\n\n' +
      '## Mendapatkan API key\n' +
      'Admin membuat key lewat `POST /api/api-keys` dengan header `X-Admin-Pin: <PIN admin>`. ' +
      'Key hanya ditampilkan **sekali** di response, jadi simpan baik-baik. Key dapat dicabut lewat `DELETE /api/api-keys/{id}`.\n\n' +
      '```\ncurl -H "X-API-Key: hdfc_xxx" https://<host>/api/reports?filter=today\n```',
  },
  servers: [{ url: '/', description: 'Server saat ini' }],
  security: [{ ApiKeyAuth: [] }],
  tags: [
    { name: 'Health', description: 'Cek status server' },
    { name: 'API Keys', description: 'Kelola API key (khusus admin, memakai header X-Admin-Pin)' },
    { name: 'Settings', description: 'PIN admin & konfigurasi konversi' },
    { name: 'Outlets', description: 'Data outlet' },
    { name: 'Products', description: 'Master produk / menu penjualan' },
    { name: 'Master Barang', description: 'Master barang (bahan & barang jadi)' },
    { name: 'Master Stock Items', description: 'Item stok awal' },
    { name: 'Master Tosser Items', description: 'Item tosser in / out' },
    { name: 'Master Expense Categories', description: 'Kategori pengeluaran' },
    { name: 'Master Ending Stock Items', description: 'Item sisa stok' },
    { name: 'Reports', description: 'Laporan harian outlet' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        security: [],
        responses: {
          200: {
            description: 'Server berjalan',
            content: json({
              type: 'object',
              properties: {
                status: { type: 'string', example: 'ok' },
                app: { type: 'string', example: 'HD Fried Chicken Laporan Harian Outlet' },
                database: { type: 'string', example: 'MySQL' },
              },
            }),
          },
        },
      },
    },

    '/api/api-keys': {
      get: {
        tags: ['API Keys'],
        summary: 'Daftar API key',
        description: 'Nilai key asli tidak pernah ditampilkan lagi; hanya `key_prefix` untuk identifikasi.',
        security: [{ AdminPin: [] }],
        responses: {
          200: { description: 'OK', content: json(arrayOf('ApiKey')) },
          401: errorResponse('PIN admin tidak ada / salah'),
          429: errorResponse('Terlalu banyak percobaan PIN salah'),
        },
      },
      post: {
        tags: ['API Keys'],
        summary: 'Buat API key baru',
        description: 'Response berisi `api_key` — **hanya ditampilkan sekali**. Simpan dan berikan ke user/integrasi.',
        security: [{ AdminPin: [] }],
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['name'],
            properties: {
              name: { type: 'string', example: 'Integrasi Dashboard Keuangan' },
              scope: { type: 'string', enum: ['read', 'write'], default: 'read' },
            },
          }),
        },
        responses: {
          201: { description: 'API key dibuat', content: json(ref('ApiKeyCreated')) },
          400: errorResponse('Data tidak valid'),
          401: errorResponse('PIN admin tidak ada / salah'),
          429: errorResponse('Terlalu banyak percobaan PIN salah'),
        },
      },
    },
    '/api/api-keys/{id}': {
      delete: {
        tags: ['API Keys'],
        summary: 'Cabut (revoke) API key',
        security: [{ AdminPin: [] }],
        parameters: [idParam],
        responses: {
          200: deleteResponse,
          401: errorResponse('PIN admin tidak ada / salah'),
          404: errorResponse('API key tidak ditemukan atau sudah dicabut'),
        },
      },
    },

    '/api/settings': {
      get: {
        tags: ['Settings'],
        summary: 'Ambil semua pengaturan',
        description: 'Jika diakses dengan API key, field `admin_pin` tidak disertakan.',
        responses: {
          200: { description: 'OK', content: json(ref('AdminSettings')) },
          500: errorResponse('Server error'),
        },
      },
    },
    '/api/settings/pin': {
      put: {
        tags: ['Settings'],
        summary: 'Ubah PIN admin',
        description: 'Hanya dari aplikasi web; request dengan API key ditolak (403).',
        requestBody: {
          required: true,
          content: json({
            type: 'object',
            required: ['pin'],
            properties: { pin: { type: 'string', example: '1234' } },
          }),
        },
        responses: {
          200: { description: 'PIN berhasil diubah', content: json({ type: 'object', additionalProperties: true }) },
          400: errorResponse('PIN tidak valid'),
        },
      },
    },
    '/api/settings/conversion': {
      get: {
        tags: ['Settings'],
        summary: 'Ambil konfigurasi konversi ayam & nasi',
        responses: {
          200: { description: 'OK', content: json(ref('ChickenConversionConfig')) },
          500: errorResponse('Server error'),
        },
      },
      put: {
        tags: ['Settings'],
        summary: 'Ubah konfigurasi konversi ayam & nasi',
        requestBody: { required: true, content: json(ref('ChickenConversionConfig')) },
        responses: {
          200: {
            description: 'Berhasil diperbarui',
            content: json({
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                conversion: ref('ChickenConversionConfig'),
              },
            }),
          },
          400: errorResponse('Data tidak valid'),
        },
      },
    },

    ...crudPaths({ path: '/api/outlets', tag: 'Outlets', label: 'outlet', schema: 'Outlet', inputSchema: 'OutletInput' }),
    ...crudPaths({
      path: '/api/products',
      tag: 'Products',
      label: 'produk',
      schema: 'Product',
      inputSchema: 'ProductInput',
      listQuery: [
        {
          name: 'outlet_type',
          in: 'query',
          required: false,
          schema: { type: 'string', enum: ['traditional', 'modern'] },
          description: 'Filter produk berdasarkan tipe outlet',
        },
      ],
    }),
    ...crudPaths({
      path: '/api/master/barang',
      tag: 'Master Barang',
      label: 'master barang',
      schema: 'MasterBarang',
      inputSchema: 'MasterBarangInput',
    }),
    ...crudPaths({
      path: '/api/master/stock-items',
      tag: 'Master Stock Items',
      label: 'item stok',
      schema: 'StockItem',
      inputSchema: 'StockItemInput',
    }),
    ...crudPaths({
      path: '/api/master/tosser-items',
      tag: 'Master Tosser Items',
      label: 'item tosser',
      schema: 'TosserItem',
      inputSchema: 'TosserItemInput',
    }),
    ...crudPaths({
      path: '/api/master/expense-categories',
      tag: 'Master Expense Categories',
      label: 'kategori pengeluaran',
      schema: 'ExpenseCategory',
      inputSchema: 'ExpenseCategoryInput',
    }),
    ...crudPaths({
      path: '/api/master/ending-stock-items',
      tag: 'Master Ending Stock Items',
      label: 'item sisa stok',
      schema: 'EndingStockItem',
      inputSchema: 'EndingStockItemInput',
    }),

    '/api/reports': {
      get: {
        tags: ['Reports'],
        summary: 'Daftar laporan harian',
        description:
          'Diurutkan dari tanggal terbaru. Jika `filter` diisi, `startDate`/`endDate` diabaikan. Rentang tanggal hanya dipakai jika `startDate` **dan** `endDate` diisi.',
        parameters: [
          {
            name: 'filter',
            in: 'query',
            schema: { type: 'string', enum: ['today', 'week', 'month'] },
            description: 'today = hari ini, week = 7 hari terakhir, month = bulan berjalan',
          },
          {
            name: 'outlet',
            in: 'query',
            schema: { type: 'string', example: 'Cisalak' },
            description: 'Nama outlet (case-insensitive). Isi "Semua" atau kosongkan untuk semua outlet.',
          },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date', example: '2026-11-01' } },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date', example: '2026-11-30' } },
        ],
        responses: {
          200: { description: 'OK', content: json(arrayOf('DailyReport')) },
          500: errorResponse('Server error'),
        },
      },
      post: {
        tags: ['Reports'],
        summary: 'Buat laporan harian baru',
        requestBody: { required: true, content: json(ref('ReportFormData')) },
        responses: {
          201: { description: 'Laporan berhasil dibuat', content: json(ref('DailyReport')) },
          400: errorResponse('Tanggal laporan, nama outlet, dan nama pegawai wajib diisi'),
          500: errorResponse('Gagal menyimpan laporan'),
        },
      },
    },
    '/api/reports/{id}': {
      get: {
        tags: ['Reports'],
        summary: 'Detail laporan',
        parameters: [idParam],
        responses: {
          200: { description: 'OK', content: json(ref('DailyReport')) },
          400: errorResponse('ID laporan tidak valid'),
          404: errorResponse('Laporan tidak ditemukan'),
          500: errorResponse('Server error'),
        },
      },
      put: {
        tags: ['Reports'],
        summary: 'Ubah laporan',
        parameters: [idParam],
        requestBody: { required: true, content: json(ref('ReportFormData')) },
        responses: {
          200: { description: 'Laporan berhasil diperbarui', content: json(ref('DailyReport')) },
          400: errorResponse('ID tidak valid atau field wajib kosong'),
          404: errorResponse('Laporan tidak ditemukan'),
          500: errorResponse('Gagal memperbarui laporan'),
        },
      },
      delete: {
        tags: ['Reports'],
        summary: 'Hapus laporan',
        parameters: [idParam],
        responses: {
          200: deleteResponse,
          400: errorResponse('ID laporan tidak valid'),
          404: errorResponse('Laporan tidak ditemukan'),
          500: errorResponse('Server error'),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
        description: 'API key dari admin (format `hdfc_...`).',
      },
      AdminPin: {
        type: 'apiKey',
        in: 'header',
        name: 'X-Admin-Pin',
        description: 'PIN admin 4 digit, khusus untuk mengelola API key.',
      },
    },
    schemas: {
      ApiKey: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Integrasi Dashboard Keuangan' },
          key_prefix: { type: 'string', example: 'hdfc_Ab3dE5', description: '12 karakter awal key' },
          scope: { type: 'string', enum: ['read', 'write'] },
          active: { type: 'boolean', example: true },
          last_used_at: { type: 'string', nullable: true, example: '2026-11-10 09:15:00' },
          created_at: { type: 'string', example: '2026-11-10 08:00:00' },
          revoked_at: { type: 'string', nullable: true, example: null },
        },
      },
      ApiKeyCreated: {
        allOf: [
          ref('ApiKey'),
          {
            type: 'object',
            properties: {
              api_key: {
                type: 'string',
                example: 'hdfc_Ab3dE5fG7hJ9kL1mN3pQ5rS7tV9wX1yZ3aB5cD7eF9g',
                description: 'Key lengkap — hanya ditampilkan sekali',
              },
            },
          },
        ],
      },
      Error: {
        type: 'object',
        properties: { error: { type: 'string', example: 'Data tidak ditemukan' } },
      },
      DeleteResult: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Data berhasil dihapus' },
        },
      },
      ChickenConversionConfig: {
        type: 'object',
        required: ['pb_ratio', 'pk_ratio', 'pb_kg_weight', 'pk_kg_weight'],
        properties: {
          pb_ratio: { type: 'number', example: 5, description: 'pcs Goreng Ayam PB per olahan' },
          pk_ratio: { type: 'number', example: 4, description: 'pcs Goreng Ayam PK per olahan' },
          pb_kg_weight: { type: 'number', example: 0.5, description: 'kg ayam mentah per olahan PB' },
          pk_kg_weight: { type: 'number', example: 0.5, description: 'kg ayam mentah per olahan PK' },
          masak_nasi_ratio: { type: 'number', example: 12, description: 'porsi nasi per 1 kg beras' },
        },
      },
      AdminSettings: {
        type: 'object',
        properties: {
          admin_pin: { type: 'string', example: '1234' },
          conversion: ref('ChickenConversionConfig'),
        },
      },
      Outlet: outletSchema,
      OutletInput: withoutId(outletSchema),
      ProductIngredient: productIngredientSchema,
      ItemsComposition: itemsCompositionSchema,
      Product: productSchema,
      ProductInput: withoutId(productSchema),
      MasterBarang: masterBarangSchema,
      MasterBarangInput: withoutId(masterBarangSchema),
      StockItem: stockItemSchema,
      StockItemInput: withoutId(stockItemSchema),
      TosserItem: tosserItemSchema,
      TosserItemInput: withoutId(tosserItemSchema),
      ExpenseCategory: expenseCategorySchema,
      ExpenseCategoryInput: withoutId(expenseCategorySchema),
      EndingStockItem: endingStockItemSchema,
      EndingStockItemInput: withoutId(endingStockItemSchema),
      TosserData: {
        type: 'object',
        additionalProperties: true,
        properties: {
          goreng_ayam_pb: { type: 'string', example: '0' },
          goreng_ayam_pk: { type: 'string', example: '0' },
          goreng_kulit: { type: 'string', example: '0' },
          goreng_kulit_ck: { type: 'string' },
          nasi: { type: 'string', example: '0' },
          s_chili_oil: { type: 'string', example: '0' },
          s_geprek: { type: 'string', example: '0' },
        },
      },
      StockData: stockDataSchema,
      SaleItem: {
        type: 'object',
        required: ['product_id', 'product_name', 'price', 'quantity', 'subtotal'],
        properties: {
          product_id: { type: 'integer', example: 102 },
          product_name: { type: 'string', example: 'Hemat 2' },
          price: { type: 'number', example: 23000 },
          quantity: { type: 'integer', example: 3 },
          subtotal: { type: 'number', example: 69000 },
          description: { type: 'string' },
          barang_id: { type: 'integer' },
          ingredients: { type: 'array', items: ref('ProductIngredient') },
          items_composition: ref('ItemsComposition'),
        },
      },
      ExpenseData: {
        type: 'object',
        description: 'Nominal pengeluaran per kategori (key mengikuti master expense categories).',
        additionalProperties: true,
        properties: {
          gas: { type: 'number', example: 0 },
          galon: { type: 'number', example: 8000 },
          clean_tools: { type: 'number' },
          kulit: { type: 'number' },
          meal: { type: 'number', example: 25000 },
          bonus: { type: 'number', example: 0 },
          lain_lain: { type: 'number', example: 0 },
          lain_lain_keterangan: { type: 'string' },
          beras: { type: 'number' },
          saus: { type: 'number' },
          minyak: { type: 'number' },
          total_expense: { type: 'number', example: 33000 },
        },
      },
      PaymentData: {
        type: 'object',
        required: ['tunai', 'qr', 'tf'],
        properties: {
          tunai: { type: 'number', example: 100000 },
          qr: { type: 'number', example: 50000 },
          tf: { type: 'number', example: 0 },
          total_payment: { type: 'number', example: 150000 },
        },
      },
      ReportFormData: reportFormSchema,
      DailyReport: {
        allOf: [
          ref('ReportFormData'),
          {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              total_income: { type: 'number', example: 183000 },
              total_expense: { type: 'number', example: 33000 },
              final_total: { type: 'number', example: 150000 },
              is_balanced: { type: 'boolean', example: true },
              balance_difference: { type: 'number', example: 0 },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' },
            },
          },
        ],
      },
    },
  },
};
