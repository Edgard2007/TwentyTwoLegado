import { AdminSidebar } from "@/components/AdminSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import supabase from "@/utils/supabase";
import { useEffect, useState } from "react";
import {
  Plus, Pencil, Trash2, Tag, Menu, X, Settings, ChevronLeft, ChevronRight,
  Image as ImageIcon, Upload, Loader2
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

// Definir os tamanhos padrão para cada tipo de categoria
const TAMANHOS_CALCADOS = ["34", "35", "36", "37", "38", "39", "40", "41", "42", "43", "44"];
const TAMANHOS_ROUPAS = ["PP", "P", "M", "G", "GG"];
const TAMANHOS_UNICO = ["Único"];

// Mapeamento de categorias para tipos de tamanhos
const CATEGORIA_TIPO_TAMANHO: Record<string, string> = {
  // Produtos físicos
  'Tênis': 'calcados',
  'Sapatos': 'calcados',
  'Chinelos': 'calcados',
  'Sandálias': 'calcados',
  'Botas': 'calcados',
  'Camisetas': 'roupas',
  'Camisas': 'roupas',
  'Blusas': 'roupas',
  'Calças': 'roupas',
  'Bermudas': 'roupas',
  'Shorts': 'roupas',
  'Jaquetas': 'roupas',
  'Conjuntos': 'roupas',
  'Saias': 'roupas',
  'Camisas de Time': 'roupas',
  'Feminino': 'roupas',
  'Bonés': 'unico',
  'Óculos': 'unico',
  'Relógios': 'unico',
  'Cintos': 'unico',
  'Bolsas': 'unico',
  'Mochilas': 'unico',

  // Coleções promocionais (sales)
  'TECH DAY 22/10': 'sale',
  'AS MINAS VESTEM 22': 'sale',
};

// ================= FUNÇÕES PARA FORMATAR PREÇOS (DECIMAL) =================

const formatPriceInput = (value: string): string => {
  if (value === '') return '';
  let cleanValue = value.replace(/[^\d]/g, '');
  if (!cleanValue) return '';
  if (cleanValue.length > 2) {
    const integerPart = cleanValue.slice(0, -2);
    const decimalPart = cleanValue.slice(-2);
    return `${integerPart},${decimalPart}`;
  }
  return `0,${cleanValue.padStart(2, '0')}`;
};

const parsePriceToDecimal = (priceStr: string): number => {
  if (!priceStr || priceStr.trim() === '') return 0;
  const cleanStr = priceStr.replace(/[^\d,]/g, '');
  if (!cleanStr) return 0;
  const normalized = cleanStr.replace(',', '.');
  const price = parseFloat(normalized);
  return isNaN(price) ? 0 : parseFloat(price.toFixed(2));
};

const formatPriceDisplay = (price: number): string => {
  return price.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true
  });
};

const formatDecimalToString = (price: number): string => {
  if (!price) return '';
  const priceNum = typeof price === 'number' ? price : parseFloat(price);
  if (isNaN(priceNum)) return '';
  return priceNum.toFixed(2).replace('.', ',');
};

const calculateDiscountPercentage = (originalPrice: number, discountPrice: number): number => {
  if (!originalPrice || !discountPrice || originalPrice <= 0) return 0;
  const percentage = ((originalPrice - discountPrice) / originalPrice) * 100;
  return Math.round(percentage * 100) / 100;
};

const AdminProducts = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categories, setCategories] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [openCategoryDialog, setOpenCategoryDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [hasDiscount, setHasDiscount] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showSoldOutOnly, setShowSoldOutOnly] = useState(false);

  // Estados para gerenciamento de categorias
  const [newCategoryName, setNewCategoryName] = useState("");
  const [selectedTipoTamanho, setSelectedTipoTamanho] = useState("calcados");
  const [categoryToDelete, setCategoryToDelete] = useState<any>(null);
  const [openDeleteCategoryDialog, setOpenDeleteCategoryDialog] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);

  // Estados para paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(6);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  // Estados para múltiplas imagens
  const [productImages, setProductImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [form, setForm] = useState({
    name: "",
    price: "",
    discount_price: "",
    description: "",
    category_id: "",
    category_name: "",
    image_url: "",
    is_sold_out: false,
    is_imported: false,
    physical_type_for_sale: "", // Para coleções de sale
  });

  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [currentSizes, setCurrentSizes] = useState<string[]>([]);

  /* ================= RESPONSIVIDADE ================= */

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);

      if (window.innerWidth < 640) {
        setItemsPerPage(4);
      } else if (window.innerWidth < 1024) {
        setItemsPerPage(6);
      } else {
        setItemsPerPage(9);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (windowWidth < 1024) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true);
    }
  }, [windowWidth]);

  /* ================= LOAD ================= */

  const loadProducts = async () => {
    setLoading(true);

    // Buscar produtos com suas categorias
    const { data: productsData, error: productsError } = await supabase
      .from("products")
      .select("*, categories(name)")
      .order("created_at", { ascending: false });

    if (productsError) {
      console.error("Erro ao carregar produtos:", productsError);
      setLoading(false);
      return;
    }

    // Se não há produtos, apenas atualiza o estado
    if (!productsData || productsData.length === 0) {
      setProducts([]);
      setFilteredProducts([]);
      setLoading(false);
      return;
    }

    // Pegar todos os IDs dos produtos
    const productIds = productsData.map(p => p.id);

    // Buscar todas as imagens de uma vez
    const { data: imagesData, error: imagesError } = await supabase
      .from("product_images")
      .select("product_id, image_url")
      .in("product_id", productIds)
      .order("position", { ascending: true });

    if (imagesError) {
      console.error("Erro ao carregar imagens:", imagesError);
    }

    // Organizar imagens por produto
    const imagesByProduct: Record<number, string[]> = {};
    imagesData?.forEach(img => {
      if (!imagesByProduct[img.product_id]) {
        imagesByProduct[img.product_id] = [];
      }
      imagesByProduct[img.product_id].push(img.image_url);
    });

    // Processar os dados dos produtos
    const processedData = (productsData || []).map(product => ({
      ...product,
      price: typeof product.price === 'string'
        ? parseFloat(product.price)
        : Number(product.price),
      discount_price: product.discount_price
        ? (typeof product.discount_price === 'string'
          ? parseFloat(product.discount_price)
          : Number(product.discount_price))
        : 0,
      all_images: imagesByProduct[product.id] || (product.image_url ? [product.image_url] : [])
    }));

    setProducts(processedData);
    setFilteredProducts(processedData);
    setCurrentPage(1);
    setLoading(false);
  };

  const loadCategories = async () => {
    setLoadingCategories(true);
    const { data } = await supabase.from("categories").select("*").order("name");
    setCategories(data || []);
    setLoadingCategories(false);
  };

  useEffect(() => {
    loadProducts();
    loadCategories();

    const initialSizes: Record<string, string> = {};
    TAMANHOS_CALCADOS.forEach((s) => (initialSizes[s] = ""));
    setSizes(initialSizes);
    setCurrentSizes(TAMANHOS_CALCADOS);
  }, []);

  /* ================= FILTRO DE PESQUISA ================= */

  useEffect(() => {
    let filtered = products;

    // Aplicar busca por texto
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(product => {
        return (
          product.name.toLowerCase().includes(searchLower) ||
          (product.description && product.description.toLowerCase().includes(searchLower)) ||
          (product.categories?.name && product.categories.name.toLowerCase().includes(searchLower)) ||
          product.id.toString().includes(searchLower) ||
          (product.price && product.price.toString().includes(searchLower))
        );
      });
    }

    // Aplicar filtro de esgotados
    if (showSoldOutOnly) {
      filtered = filtered.filter(product => product.is_sold_out);
    }

    setFilteredProducts(filtered);
    setCurrentPage(1);
  }, [searchTerm, products, showSoldOutOnly]);

  /* ================= PAGINAÇÃO ================= */

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentProducts = filteredProducts.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  /* ================= GERENCIAMENTO DE CATEGORIAS ================= */

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      alert("Digite um nome para a categoria!");
      return;
    }

    const categoryExists = categories.some(
      c => c.name.toLowerCase() === newCategoryName.trim().toLowerCase()
    );

    if (categoryExists) {
      alert("Esta categoria já existe!");
      return;
    }

    const { data, error } = await supabase
      .from("categories")
      .insert([{ name: newCategoryName.trim() }])
      .select()
      .single();

    if (error) {
      alert(`Erro ao criar categoria: ${error.message}`);
      return;
    }

    CATEGORIA_TIPO_TAMANHO[data.name] = selectedTipoTamanho;

    await loadCategories();
    setNewCategoryName("");
    setSelectedTipoTamanho("calcados");
    setOpenCategoryDialog(false);

    alert("Categoria criada com sucesso!");
  };

  const handleDeleteCategory = async () => {
    if (!categoryToDelete) return;

    const { data: productsWithCategory, error: checkError } = await supabase
      .from("products")
      .select("id")
      .eq("category_id", categoryToDelete.id)
      .limit(1);

    if (checkError) {
      alert(`Erro ao verificar produtos: ${checkError.message}`);
      return;
    }

    if (productsWithCategory && productsWithCategory.length > 0) {
      alert(`Não é possível excluir a categoria "${categoryToDelete.name}" pois existem produtos vinculados a ela.`);
      return;
    }

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", categoryToDelete.id);

    if (error) {
      alert(`Erro ao excluir categoria: ${error.message}`);
      return;
    }

    delete CATEGORIA_TIPO_TAMANHO[categoryToDelete.name];

    await loadCategories();
    setOpenDeleteCategoryDialog(false);
    setCategoryToDelete(null);

    alert("Categoria excluída com sucesso!");
  };

  /* ================= HANDLE PRICE CHANGE ================= */

  const handlePriceChange = (value: string, field: 'price' | 'discount_price') => {
    if (value === '') {
      setForm({ ...form, [field]: '' });
      return;
    }

    const digitsOnly = value.replace(/[^\d]/g, '');

    if (digitsOnly === '') {
      setForm({ ...form, [field]: '' });
      return;
    }

    const formatted = formatPriceInput(digitsOnly);
    setForm({ ...form, [field]: formatted });
  };

  /* ================= HANDLE CATEGORY CHANGE ================= */

  const handleCategoryChange = (categoryId: string) => {
    const category = categories.find(c => String(c.id) === categoryId);
    const categoryName = category?.name || "";

    setForm({
      ...form,
      category_id: categoryId,
      category_name: categoryName,
      physical_type_for_sale: "", // Reset quando mudar de categoria
    });

    const tipoTamanho = CATEGORIA_TIPO_TAMANHO[categoryName] || 'calcados';

    // Se for uma coleção sale, não definir tamanhos ainda
    if (tipoTamanho === 'sale') {
      setCurrentSizes([]);
      setSizes({});
      return;
    }

    let novosTamanhos: string[];
    switch (tipoTamanho) {
      case 'calcados':
        novosTamanhos = TAMANHOS_CALCADOS;
        break;
      case 'roupas':
        novosTamanhos = TAMANHOS_ROUPAS;
        break;
      case 'unico':
        novosTamanhos = TAMANHOS_UNICO;
        break;
      default:
        novosTamanhos = TAMANHOS_CALCADOS;
    }

    setCurrentSizes(novosTamanhos);

    const novosSizes: Record<string, string> = {};
    novosTamanhos.forEach((s) => {
      novosSizes[s] = sizes[s] || "";
    });
    setSizes(novosSizes);
  };

  // Effect para atualizar tamanhos quando physical_type_for_sale mudar
  useEffect(() => {
    if (form.category_name && CATEGORIA_TIPO_TAMANHO[form.category_name] === 'sale' && form.physical_type_for_sale) {
      let novosTamanhos: string[];
      switch (form.physical_type_for_sale) {
        case 'calcados':
          novosTamanhos = TAMANHOS_CALCADOS;
          break;
        case 'roupas':
          novosTamanhos = TAMANHOS_ROUPAS;
          break;
        case 'unico':
          novosTamanhos = TAMANHOS_UNICO;
          break;
        default:
          novosTamanhos = [];
      }

      setCurrentSizes(novosTamanhos);
      const novosSizes: Record<string, string> = {};
      novosTamanhos.forEach((s) => {
        novosSizes[s] = sizes[s] || "";
      });
      setSizes(novosSizes);
    }
  }, [form.physical_type_for_sale, form.category_name]);

  /* ================= FUNÇÕES PARA MÚLTIPLAS IMAGENS ================= */

  const handleImageUpload = (files: FileList | null) => {
    if (!files) return;

    const newFiles = Array.from(files);

    const validFiles = newFiles.filter(file => {
      if (!file.type.startsWith('image/')) {
        alert(`Arquivo ${file.name} não é uma imagem válida`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert(`Arquivo ${file.name} excede o limite de 5MB`);
        return false;
      }
      return true;
    });

    setProductImages(prev => [...prev, ...validFiles]);
  };

  const removeImage = (index: number, isExisting: boolean = false) => {
    if (isExisting) {
      setExistingImages(prev => prev.filter((_, i) => i !== index));
    } else {
      setProductImages(prev => prev.filter((_, i) => i !== index));
    }
    if (currentImageIndex >= index) {
      setCurrentImageIndex(Math.max(0, currentImageIndex - 1));
    }
  };

  const uploadMultipleImages = async (productId: number): Promise<string[]> => {
    if (productImages.length === 0) return [];

    const uploadedUrls: string[] = [];
    setUploadingImages(true);

    for (let i = 0; i < productImages.length; i++) {
      const file = productImages[i];
      const ext = file.name.split(".").pop();
      const path = `products/${productId}/${crypto.randomUUID()}.${ext}`;

      try {
        const { error } = await supabase.storage
          .from("product-images")
          .upload(path, file);

        if (error) {
          console.error(`Erro ao fazer upload da imagem ${i + 1}:`, error);
          continue;
        }

        const imageUrl = supabase.storage
          .from("product-images")
          .getPublicUrl(path).data.publicUrl;

        // Obter a posição atual para a nova imagem
        const { data: currentImages } = await supabase
          .from("product_images")
          .select("position")
          .eq("product_id", productId)
          .order("position", { ascending: false });

        const nextPosition = currentImages && currentImages.length > 0
          ? (currentImages[0].position || 0) + 1
          : 1;

        // Salvar referência no banco de dados
        const { error: dbError } = await supabase
          .from("product_images")
          .insert({
            product_id: productId,
            image_url: imageUrl,
            position: nextPosition + i
          });

        if (!dbError) {
          uploadedUrls.push(imageUrl);
        }
      } catch (error) {
        console.error(`Erro no upload da imagem ${i + 1}:`, error);
      }
    }

    setUploadingImages(false);
    return uploadedUrls;
  };

  /* ================= DELETE PRODUCT ================= */

  const removeProduct = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir este produto?")) return;

    setDeletingId(id);

    try {
      // 1. Primeiro, excluir os tamanhos relacionados ao produto
      const { error: sizesError } = await supabase
        .from("product_sizes")
        .delete()
        .eq("product_id", id);

      if (sizesError) {
        console.error("Erro ao excluir tamanhos:", sizesError);
        alert(`Erro ao excluir tamanhos do produto: ${sizesError.message}`);
        setDeletingId(null);
        return;
      }

      // 2. Excluir as imagens relacionadas ao produto
      const { error: imagesError } = await supabase
        .from("product_images")
        .delete()
        .eq("product_id", id);

      if (imagesError) {
        console.error("Erro ao excluir imagens:", imagesError);
        alert(`Erro ao excluir imagens do produto: ${imagesError.message}`);
        setDeletingId(null);
        return;
      }

      // 3. Excluir o produto
      const { error: productError } = await supabase
        .from("products")
        .delete()
        .eq("id", id);

      if (productError) {
        console.error("Erro ao excluir produto:", productError);
        alert(`Erro ao excluir produto: ${productError.message}`);
        setDeletingId(null);
        return;
      }

      // 4. Recarregar lista de produtos
      await loadProducts();

      alert("Produto excluído com sucesso!");
    } catch (error) {
      console.error("Erro inesperado ao excluir produto:", error);
      alert("Ocorreu um erro inesperado ao excluir o produto.");
    } finally {
      setDeletingId(null);
    }
  };

  /* ================= EDIT ================= */

  const openEdit = async (product: any) => {
    setEditingProduct(product);
    setOpen(true);

    const categoryName = product.categories?.name || "";
    const tipoTamanho = CATEGORIA_TIPO_TAMANHO[categoryName] || 'calcados';

    let tamanhosParaMostrar: string[];

    // Se for sale, usar o physical_type salvo no produto
    if (tipoTamanho === 'sale' && product.physical_type) {
      switch (product.physical_type) {
        case 'calcados':
          tamanhosParaMostrar = TAMANHOS_CALCADOS;
          break;
        case 'roupas':
          tamanhosParaMostrar = TAMANHOS_ROUPAS;
          break;
        case 'unico':
          tamanhosParaMostrar = TAMANHOS_UNICO;
          break;
        default:
          tamanhosParaMostrar = TAMANHOS_CALCADOS;
      }
    } else {
      switch (tipoTamanho) {
        case 'calcados':
          tamanhosParaMostrar = TAMANHOS_CALCADOS;
          break;
        case 'roupas':
          tamanhosParaMostrar = TAMANHOS_ROUPAS;
          break;
        case 'unico':
          tamanhosParaMostrar = TAMANHOS_UNICO;
          break;
        default:
          tamanhosParaMostrar = TAMANHOS_CALCADOS;
      }
    }

    setCurrentSizes(tamanhosParaMostrar);

    const priceDisplay = product.price ? formatDecimalToString(product.price) : '';
    const discountPriceDisplay = product.discount_price ? formatDecimalToString(product.discount_price) : '';

    const hasDiscountValue = product.discount_price && product.discount_price > 0 && product.discount_price < product.price;
    setHasDiscount(hasDiscountValue);

    setForm({
      name: product.name || "",
      price: priceDisplay,
      discount_price: discountPriceDisplay,
      description: product.description || "",
      category_id: product.category_id?.toString() || "",
      category_name: categoryName,
      image_url: product.image_url || "",
      is_sold_out: product.is_sold_out || false,
      is_imported: product.is_imported || false,
      physical_type_for_sale: product.physical_type || "",
    });

    // Carregar imagens existentes
    setExistingImages(product.all_images || []);
    setProductImages([]);
    setCurrentImageIndex(0);

    const { data: sizesData } = await supabase
      .from("product_sizes")
      .select("*")
      .eq("product_id", product.id);

    const mapped: Record<string, string> = {};

    tamanhosParaMostrar.forEach((s) => (mapped[s] = ""));

    sizesData?.forEach((s) => {
      if (tamanhosParaMostrar.includes(s.size)) {
        mapped[s.size] = String(s.stock);
      }
    });

    setSizes(mapped);
  };

  /* ================= RESET FORM ================= */

  const resetForm = () => {
    setEditingProduct(null);
    setHasDiscount(false);
    setForm({
      name: "",
      price: "",
      discount_price: "",
      description: "",
      category_id: "",
      category_name: "",
      image_url: "",
      is_sold_out: false,
      is_imported: false,
      physical_type_for_sale: "",
    });

    const initialSizes: Record<string, string> = {};
    TAMANHOS_CALCADOS.forEach((s) => (initialSizes[s] = ""));
    setSizes(initialSizes);
    setCurrentSizes(TAMANHOS_CALCADOS);

    setProductImages([]);
    setExistingImages([]);
    setCurrentImageIndex(0);
  };

  /* ================= SAVE ================= */

  const handleSaveProduct = async () => {
    if (!form.name || !form.price || !form.category_id) {
      alert("Preencha nome, preço e categoria!");
      return;
    }

    const priceDecimal = parsePriceToDecimal(form.price);
    const discountPriceDecimal = hasDiscount && form.discount_price
      ? parsePriceToDecimal(form.discount_price)
      : 0;

    if (priceDecimal <= 0) {
      alert("O preço original deve ser maior que zero!");
      return;
    }

    if (hasDiscount) {
      if (!form.discount_price) {
        alert("Preencha o preço com desconto ou desative o desconto!");
        return;
      }

      if (discountPriceDecimal <= 0) {
        alert("O preço com desconto deve ser maior que zero!");
        return;
      }

      if (discountPriceDecimal >= priceDecimal) {
        alert("O preço com desconto deve ser menor que o preço original!");
        return;
      }
    }

    // Validar se é sale e se physical_type foi selecionado
    const isSaleCategory = CATEGORIA_TIPO_TAMANHO[form.category_name] === 'sale';
    if (isSaleCategory && !form.physical_type_for_sale) {
      alert("Para produtos em coleção promocional, selecione o tipo real do produto!");
      return;
    }

    let productId = editingProduct?.id;

    // Determinar a imagem principal
    const mainImage = existingImages.length > 0 ? existingImages[0] : null;

    const productData: any = {
      name: form.name,
      price: priceDecimal,
      description: form.description,
      category_id: Number(form.category_id),
      image_url: mainImage,
      updated_at: new Date().toISOString(),
      is_sold_out: form.is_sold_out,
      is_imported: form.is_imported,
      // Salvar o physical_type se for uma coleção sale
      physical_type: isSaleCategory ? form.physical_type_for_sale : null,
    };

    if (hasDiscount && discountPriceDecimal > 0) {
      productData.discount_price = discountPriceDecimal;
      productData.discount_percentage = calculateDiscountPercentage(
        priceDecimal,
        discountPriceDecimal
      );
    } else {
      productData.discount_price = null;
      productData.discount_percentage = null;
    }

    if (editingProduct) {
      // Atualizar produto existente
      const { error } = await supabase
        .from("products")
        .update(productData)
        .eq("id", productId);

      if (error) {
        alert(`Erro ao atualizar produto: ${error.message}`);
        return;
      }

      // Atualizar imagens - deletar todas e inserir as atuais
      await supabase
        .from("product_images")
        .delete()
        .eq("product_id", productId);

      // Inserir imagens existentes
      for (let i = 0; i < existingImages.length; i++) {
        await supabase
          .from("product_images")
          .insert({
            product_id: productId,
            image_url: existingImages[i],
            position: i + 1
          });
      }

      // Fazer upload das novas imagens
      if (productImages.length > 0) {
        await uploadMultipleImages(productId);
      }
    } else {
      // Criar novo produto
      productData.created_at = new Date().toISOString();

      const { data, error } = await supabase
        .from("products")
        .insert(productData)
        .select()
        .single();

      if (error) {
        alert(`Erro ao criar produto: ${error.message}`);
        return;
      }

      productId = data.id;

      // Salvar imagens existentes
      for (let i = 0; i < existingImages.length; i++) {
        await supabase
          .from("product_images")
          .insert({
            product_id: productId,
            image_url: existingImages[i],
            position: i + 1
          });
      }

      // Fazer upload das novas imagens
      if (productImages.length > 0) {
        await uploadMultipleImages(productId);
      }
    }

    // Salvar tamanhos
    await supabase.from("product_sizes").delete().eq("product_id", productId);

    const sizesPayload = Object.entries(sizes)
      .filter(([_, qty]) => qty !== "" && Number(qty) > 0)
      .map(([size, qty]) => ({
        product_id: productId,
        size,
        stock: Number(qty),
      }));

    if (sizesPayload.length > 0) {
      const { error } = await supabase.from("product_sizes").insert(sizesPayload);
      if (error) {
        alert(`Erro ao salvar tamanhos: ${error.message}`);
      }
    }

    setOpen(false);
    resetForm();
    loadProducts();
  };

  /* ================= RENDER IMAGEM CARROSSEL ================= */

  const renderImageCarousel = () => {
    const allImages = [...existingImages, ...productImages.map(f => URL.createObjectURL(f))];

    if (allImages.length === 0) {
      return (
        <div className="w-full h-48 bg-gray-800 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-700">
          <ImageIcon className="w-12 h-12 text-gray-600 mb-2" />
          <p className="text-sm text-gray-500">Nenhuma imagem adicionada</p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div className="relative w-full aspect-square bg-gray-800 rounded-lg overflow-hidden">
          <img
            src={allImages[currentImageIndex]}
            alt={`Imagem ${currentImageIndex + 1}`}
            className="w-full h-full object-cover"
          />

          {allImages.length > 1 && (
            <>
              <button
                onClick={() => setCurrentImageIndex(prev => Math.max(0, prev - 1))}
                disabled={currentImageIndex === 0}
                className="absolute left-2 top-1/2 transform -translate-y-1/2 p-1.5 bg-black/50 rounded-full hover:bg-black/70 disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5 text-white" />
              </button>
              <button
                onClick={() => setCurrentImageIndex(prev => Math.min(allImages.length - 1, prev + 1))}
                disabled={currentImageIndex === allImages.length - 1}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1.5 bg-black/50 rounded-full hover:bg-black/70 disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5 text-white" />
              </button>
            </>
          )}

          {allImages.length > 1 && (
            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 bg-black/50 px-2 py-1 rounded-full text-xs text-white">
              {currentImageIndex + 1} / {allImages.length}
            </div>
          )}
        </div>

        {allImages.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-2">
            {allImages.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentImageIndex(idx)}
                className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition ${currentImageIndex === idx ? 'border-white' : 'border-transparent hover:border-gray-500'
                  }`}
              >
                <img
                  src={img}
                  alt={`Thumb ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeImage(idx, idx < existingImages.length);
                  }}
                  className="absolute top-1 right-1 p-0.5 bg-red-500 rounded-full hover:bg-red-600"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  /* ================= RENDER TAMANHOS RESPONSIVO ================= */

  const renderSizesGrid = () => {
    const isMobile = windowWidth < 640;
    const isTablet = windowWidth >= 640 && windowWidth < 1024;

    const gridCols = isMobile ? 'grid-cols-2' : isTablet ? 'grid-cols-4' : 'grid-cols-3';

    // Se for tamanho único
    if (form.category_name && CATEGORIA_TIPO_TAMANHO[form.category_name] === 'unico') {
      return (
        <div className="space-y-3 sm:space-y-4">
          <Label className="text-gray-300 text-sm sm:text-base">Quantidade em Estoque</Label>
          <Input
            placeholder="Digite a quantidade"
            value={sizes["Único"] || ""}
            onChange={(e) => setSizes({ ...sizes, "Único": e.target.value })}
            type="number"
            min="0"
            className="w-full bg-gray-800 border-gray-700 text-white"
          />
        </div>
      );
    }

    // Se for sale e ainda não selecionou o tipo
    if (form.category_name && CATEGORIA_TIPO_TAMANHO[form.category_name] === 'sale' && !form.physical_type_for_sale) {
      return (
        <div className="p-4 bg-yellow-900/20 rounded-lg border border-yellow-700">
          <p className="text-sm text-yellow-500 text-center">
            ⚠️ Selecione o tipo real do produto acima para definir os tamanhos.
          </p>
        </div>
      );
    }

    if (currentSizes.length === 0) {
      return null;
    }

    return (
      <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <Label className="text-gray-300 text-sm sm:text-base">Tamanhos e Estoque</Label>
          <span className="text-xs text-gray-400">
            {currentSizes.length} tamanhos disponíveis
          </span>
        </div>

        <div className={`grid ${gridCols} gap-2 sm:gap-3`}>
          {currentSizes.map((size) => (
            <div key={size} className="flex items-center gap-1 sm:gap-2">
              <Input
                placeholder="0"
                type="number"
                min="0"
                value={sizes[size] || ""}
                onChange={(e) => setSizes({ ...sizes, [size]: e.target.value })}
                className="w-full bg-gray-800 border-gray-700 text-white text-sm"
              />
              <span className="text-xs sm:text-sm font-medium min-w-[25px] sm:min-w-[30px] text-white">
                {size}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  /* ================= CALCULAR DESCONTO ================= */

  const calculateDiscount = () => {
    const originalPrice = parsePriceToDecimal(form.price);
    const discountPrice = parsePriceToDecimal(form.discount_price);

    if (originalPrice > 0 && discountPrice > 0 && discountPrice < originalPrice) {
      return calculateDiscountPercentage(originalPrice, discountPrice);
    }
    return 0;
  };

  const discountPercentage = calculateDiscount();

  /* ================= RENDER PAGINAÇÃO ================= */

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const isMobile = windowWidth < 640;
    const maxVisiblePages = isMobile ? 3 : 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    const pageNumbers = [];
    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 sm:mt-8">
        <div className="text-xs sm:text-sm text-gray-400 order-2 sm:order-1">
          Mostrando {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredProducts.length)} de {filteredProducts.length} produtos
        </div>

        <div className="flex items-center gap-1 sm:gap-2 order-1 sm:order-2">
          <Button
            variant="outline"
            size={isMobile ? "sm" : "default"}
            onClick={prevPage}
            disabled={currentPage === 1}
            className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" />
            {!isMobile && <span className="ml-1">Anterior</span>}
          </Button>

          <div className="flex items-center gap-1">
            {startPage > 1 && (
              <>
                <Button
                  variant="outline"
                  size={isMobile ? "sm" : "default"}
                  onClick={() => paginate(1)}
                  className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
                >
                  1
                </Button>
                {startPage > 2 && <span className="text-gray-500 px-1">...</span>}
              </>
            )}

            {pageNumbers.map(number => (
              <Button
                key={number}
                variant={currentPage === number ? "default" : "outline"}
                size={isMobile ? "sm" : "default"}
                onClick={() => paginate(number)}
                className={currentPage === number
                  ? "bg-white text-black hover:bg-gray-200"
                  : "border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
                }
              >
                {number}
              </Button>
            ))}

            {endPage < totalPages && (
              <>
                {endPage < totalPages - 1 && <span className="text-gray-500 px-1">...</span>}
                <Button
                  variant="outline"
                  size={isMobile ? "sm" : "default"}
                  onClick={() => paginate(totalPages)}
                  className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
                >
                  {totalPages}
                </Button>
              </>
            )}
          </div>

          <Button
            variant="outline"
            size={isMobile ? "sm" : "default"}
            onClick={nextPage}
            disabled={currentPage === totalPages}
            className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white disabled:opacity-50"
          >
            {!isMobile && <span className="mr-1">Próximo</span>}
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  };

  /* ================= UI ================= */

  return (
    <div className="min-h-screen bg-black text-white">
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-3 left-3 sm:top-4 sm:left-4 z-50 p-1.5 sm:p-2 bg-gray-900 rounded-lg hover:bg-gray-800 transition-colors lg:hidden"
      >
        {sidebarOpen ? <X size={20} className="sm:w-6 sm:h-6" /> : <Menu size={20} className="sm:w-6 sm:h-6" />}
      </button>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex min-h-screen">
        <div
          className={`fixed lg:relative z-40 h-screen transition-all duration-300 ease-in-out ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
            } lg:translate-x-0`}
        >
          <AdminSidebar onClose={() => setSidebarOpen(false)} />
        </div>

        <main className="flex-1 w-full lg:w-auto p-3 sm:p-4 lg:p-8 transition-all duration-300 overflow-x-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 sm:mb-8">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold uppercase bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Produtos
              </h1>
              <p className="text-xs sm:text-sm text-gray-400 mt-0.5 sm:mt-1">
                Gerencie seus produtos e estoque
              </p>
            </div>

            <div className="flex flex-col xs:flex-row w-full sm:w-auto gap-2 order-2 sm:order-3">
              <Button
                onClick={() => setShowSoldOutOnly(!showSoldOutOnly)}
                variant={showSoldOutOnly ? "default" : "outline"}
                className={`text-sm ${showSoldOutOnly
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'border-gray-700 text-gray-300 hover:bg-gray-800'
                  }`}
              >
                <span className="mr-2">⛔</span>
                {showSoldOutOnly ? 'Mostrar todos' : 'Mostrar esgotados'}
              </Button>

              <Button
                onClick={() => setOpenCategoryDialog(true)}
                variant="outline"
                className="w-full xs:w-auto border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white text-sm sm:text-base"
              >
                <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                <span className="xs:inline">Categorias</span>
                <span className="hidden xs:inline ml-1">Gerenciar</span>
              </Button>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button
                    onClick={resetForm}
                    className="w-full xs:w-auto bg-white text-black hover:bg-gray-200 text-sm sm:text-base"
                  >
                    <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
                    <span>Adicionar</span>
                    <span className="hidden sm:inline ml-1">Produto</span>
                  </Button>
                </DialogTrigger>

                <DialogContent className="w-[95vw] sm:w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-gray-900 text-white border-gray-800 p-4 sm:p-6">
                  <DialogHeader className="mb-4">
                    <DialogTitle className="text-white text-lg sm:text-xl">
                      {editingProduct ? "Editar Produto" : "Novo Produto"}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="space-y-4 sm:space-y-5">
                    <div className="space-y-1.5 sm:space-y-2">
                      <Label htmlFor="name" className="text-gray-300 text-sm sm:text-base">
                        Nome do Produto <span className="text-red-400">*</span>
                      </Label>
                      <Input
                        id="name"
                        placeholder="Digite o nome do produto"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="bg-gray-800 border-gray-700 text-white placeholder-gray-500 text-sm sm:text-base"
                      />
                    </div>

                    <div className="space-y-1.5 sm:space-y-2">
                      <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-1">
                        <Label htmlFor="price" className="text-gray-300 text-sm sm:text-base">
                          Preço Original (R$) <span className="text-red-400">*</span>
                        </Label>
                        {form.price && (
                          <span className="text-xs text-gray-400">
                            = R$ {formatPriceDisplay(parsePriceToDecimal(form.price))}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm sm:text-base">
                          R$
                        </span>
                        <Input
                          id="price"
                          placeholder="0,00"
                          type="text"
                          inputMode="decimal"
                          value={form.price}
                          onChange={(e) => handlePriceChange(e.target.value, 'price')}
                          className="pl-10 bg-gray-800 border-gray-700 text-white placeholder-gray-500 text-sm sm:text-base"
                        />
                      </div>
                    </div>

                    {/* Opção de Esgotado */}
                    <div className="space-y-1.5 sm:space-y-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="sold-out"
                          checked={form.is_sold_out}
                          onCheckedChange={(checked) => {
                            setForm({ ...form, is_sold_out: checked });
                            // Se marcar como esgotado, desativa o desconto
                            if (checked) {
                              setHasDiscount(false);
                              setForm(prev => ({ ...prev, discount_price: "" }));
                            }
                          }}
                          className="scale-90 sm:scale-100"
                        />
                        <Label htmlFor="sold-out" className="flex items-center gap-1.5 sm:gap-2 text-gray-300 text-sm sm:text-base">
                          <span className="text-red-400">●</span>
                          <span>Produto Esgotado</span>
                        </Label>
                      </div>
                      {form.is_sold_out && (
                        <p className="text-xs text-yellow-500 ml-8">
                          ⚠️ Quando marcado como esgotado, o produto aparecerá com badge "ESGOTADO" e não poderá ser comprado
                        </p>
                      )}
                    </div>

                    {/* Opção de Produto Importado */}
                    <div className="space-y-1.5 sm:space-y-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="imported"
                          checked={form.is_imported}
                          onCheckedChange={(checked) => {
                            setForm({ ...form, is_imported: checked });
                          }}
                          className="scale-90 sm:scale-100"
                        />
                        <Label htmlFor="imported" className="flex items-center gap-1.5 sm:gap-2 text-gray-300 text-sm sm:text-base">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
                          </svg>
                          <span>Produto Importado</span>
                        </Label>
                      </div>
                      {form.is_imported && (
                        <p className="text-xs text-blue-400 ml-8">
                          ✈️ Este produto é importado - pode aparecer com badge "IMPORTADO" na loja
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5 sm:space-y-2">
                      <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          <Switch
                            checked={hasDiscount && !form.is_sold_out}
                            onCheckedChange={(checked) => {
                              setHasDiscount(checked);
                              if (!checked) setForm({ ...form, discount_price: "" });
                            }}
                            disabled={form.is_sold_out}
                            className="scale-90 sm:scale-100"
                          />
                          <Label htmlFor="discount" className="flex items-center gap-1.5 sm:gap-2 text-gray-300 text-sm sm:text-base">
                            <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            <span>Preço Promocional</span>
                          </Label>
                        </div>
                        {discountPercentage > 0 && !form.is_sold_out && (
                          <Badge variant="destructive" className="text-xs px-2 py-0.5 w-fit">
                            -{discountPercentage}%
                          </Badge>
                        )}
                      </div>

                      {hasDiscount && !form.is_sold_out && (
                        <>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm sm:text-base">
                              R$
                            </span>
                            <Input
                              id="discount_price"
                              placeholder="0,00"
                              type="text"
                              inputMode="decimal"
                              value={form.discount_price}
                              onChange={(e) => handlePriceChange(e.target.value, 'discount_price')}
                              className="pl-10 border-green-500 focus:border-green-600 bg-gray-800 text-white placeholder-gray-500 text-sm sm:text-base"
                            />
                          </div>
                          {form.discount_price && (
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-gray-400">Valor com desconto:</span>
                              <span className="text-green-400 font-semibold">
                                R$ {formatPriceDisplay(parsePriceToDecimal(form.discount_price))}
                              </span>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <div className="space-y-1.5 sm:space-y-2">
                      <Label htmlFor="category" className="text-gray-300 text-sm sm:text-base">
                        Categoria <span className="text-red-400">*</span>
                      </Label>
                      <Select
                        value={form.category_id}
                        onValueChange={handleCategoryChange}
                      >
                        <SelectTrigger className="bg-gray-800 border-gray-700 text-white text-sm sm:text-base">
                          <SelectValue placeholder="Selecione uma categoria" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-700 text-white">
                          {categories.map((c) => (
                            <SelectItem
                              key={c.id}
                              value={String(c.id)}
                              className="text-white hover:bg-gray-800 focus:bg-gray-800 text-sm sm:text-base"
                            >
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Campo para selecionar tipo físico quando for sale */}
                    {form.category_name && CATEGORIA_TIPO_TAMANHO[form.category_name] === 'sale' && (
                      <div className="space-y-1.5 sm:space-y-2">
                        <Label htmlFor="physicalType" className="text-gray-300 text-sm sm:text-base">
                          Tipo Real do Produto <span className="text-red-400">*</span>
                          <span className="text-xs text-gray-400 block mt-1">
                            Esta é uma coleção promocional. Selecione o tipo real do produto.
                          </span>
                        </Label>
                        <Select
                          value={form.physical_type_for_sale}
                          onValueChange={(value) => setForm({ ...form, physical_type_for_sale: value })}
                        >
                          <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                            <SelectValue placeholder="Selecione o tipo do produto" />
                          </SelectTrigger>
                          <SelectContent className="bg-gray-900 border-gray-700 text-white">
                            <SelectItem value="calcados">Calçado (tamanhos 37-44)</SelectItem>
                            <SelectItem value="roupas">Roupa (tamanhos P, M, G, GG)</SelectItem>
                            <SelectItem value="unico">Tamanho Único</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="space-y-3 sm:space-y-4">
                      <Label className="text-gray-300 text-sm sm:text-base">
                        Imagens do Produto
                      </Label>

                      {renderImageCarousel()}

                      <div className="border border-gray-700 rounded-md p-4 bg-gray-800">
                        <div className="flex flex-col items-center justify-center">
                          <input
                            type="file"
                            id="multiple-images"
                            multiple
                            accept="image/*"
                            onChange={(e) => handleImageUpload(e.target.files)}
                            className="hidden"
                          />
                          <label
                            htmlFor="multiple-images"
                            className="cursor-pointer flex flex-col items-center"
                          >
                            <Upload className="w-8 h-8 text-gray-400 mb-2" />
                            <span className="text-sm text-gray-300 mb-1">
                              Clique para selecionar imagens
                            </span>
                            <span className="text-xs text-gray-500">
                              PNG, JPG, JPEG até 5MB (múltiplas imagens)
                            </span>
                          </label>
                        </div>
                      </div>

                      {productImages.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs text-gray-400">
                            {productImages.length} nova(s) imagem(ns) selecionada(s)
                          </p>
                        </div>
                      )}

                      {uploadingImages && (
                        <div className="flex items-center gap-2 text-yellow-500">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span className="text-xs">Fazendo upload das imagens...</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 sm:space-y-2">
                      <Label htmlFor="description" className="text-gray-300 text-sm sm:text-base">Descrição</Label>
                      <textarea
                        id="description"
                        placeholder="Descreva os detalhes do produto..."
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        rows={4}
                        className="w-full p-2.5 sm:p-3 border rounded-md bg-gray-800 border-gray-700 text-white placeholder-gray-500 text-sm sm:text-base resize-none"
                      />
                    </div>

                    {!form.is_sold_out && renderSizesGrid()}
                    {form.is_sold_out && (
                      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                        <p className="text-sm text-gray-400 text-center">
                          ⚠️ Produto marcado como esgotado. Os campos de estoque foram desabilitados.
                        </p>
                      </div>
                    )}
                  </div>

                  <DialogFooter className="mt-6 flex-col xs:flex-row gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setOpen(false)}
                      className="w-full xs:w-auto border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white text-sm sm:text-base"
                    >
                      Cancelar
                    </Button>
                    <Button
                      onClick={handleSaveProduct}
                      disabled={uploadingImages}
                      className="w-full xs:w-auto bg-white text-black hover:bg-gray-200 text-sm sm:text-base disabled:opacity-50"
                    >
                      {uploadingImages ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Enviando...
                        </>
                      ) : (
                        editingProduct ? "Salvar Alterações" : "Criar Produto"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <div className="w-full sm:w-auto order-3 sm:order-2">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Pesquisar produtos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full sm:w-64 bg-gray-800 border-gray-700 text-white placeholder-gray-500 pl-9 pr-8 text-sm"
                />
                <svg
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <Dialog open={openCategoryDialog} onOpenChange={setOpenCategoryDialog}>
            <DialogContent className="w-[95vw] sm:w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-gray-900 text-white border-gray-800 p-4 sm:p-6">
              <DialogHeader className="mb-4">
                <DialogTitle className="text-white text-xl sm:text-2xl font-bold">
                  Gerenciar Categorias
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-base sm:text-lg font-semibold text-white">Adicionar Nova Categoria</h3>
                  <div className="grid gap-4">
                    <div className="space-y-1.5 sm:space-y-2">
                      <Label htmlFor="newCategory" className="text-gray-300 text-sm sm:text-base">
                        Nome da Categoria
                      </Label>
                      <Input
                        id="newCategory"
                        placeholder="Ex: Camisetas, Tênis, Bonés..."
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="bg-gray-800 border-gray-700 text-white placeholder-gray-500 text-sm sm:text-base"
                      />
                    </div>

                    <div className="space-y-1.5 sm:space-y-2">
                      <Label htmlFor="tipoTamanho" className="text-gray-300 text-sm sm:text-base">
                        Tipo de Tamanho
                      </Label>
                      <Select value={selectedTipoTamanho} onValueChange={setSelectedTipoTamanho}>
                        <SelectTrigger className="bg-gray-800 border-gray-700 text-white text-sm sm:text-base">
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-700 text-white">
                          <SelectItem value="calcados">Calçados (37-44)</SelectItem>
                          <SelectItem value="roupas">Roupas (P, M, G, GG)</SelectItem>
                          <SelectItem value="unico">Tamanho Único</SelectItem>
                          <SelectItem value="sale">Coleção Promocional (Sale)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      onClick={handleAddCategory}
                      className="w-full bg-white text-black hover:bg-gray-200 text-sm sm:text-base"
                    >
                      <Plus className="w-4 h-4 mr-2" /> Adicionar Categoria
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-base sm:text-lg font-semibold text-white border-t border-gray-800 pt-4">
                    Categorias Existentes ({categories.length})
                  </h3>

                  {loadingCategories ? (
                    <p className="text-gray-400 text-center py-4 text-sm">Carregando categorias...</p>
                  ) : categories.length === 0 ? (
                    <p className="text-gray-400 text-center py-4 text-sm">Nenhuma categoria cadastrada.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 sm:max-h-80 overflow-y-auto pr-1">
                      {categories.map((category) => (
                        <div
                          key={category.id}
                          className="flex flex-col xs:flex-row xs:items-center justify-between p-3 bg-gray-800/50 rounded-lg border border-gray-700 gap-2"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-white font-medium text-sm sm:text-base">
                              {category.name}
                            </span>
                            <Badge variant="outline" className="bg-gray-700 text-gray-300 border-gray-600 text-xs">
                              {CATEGORIA_TIPO_TAMANHO[category.name] === 'calcados' && 'Calçados'}
                              {CATEGORIA_TIPO_TAMANHO[category.name] === 'roupas' && 'Roupas'}
                              {CATEGORIA_TIPO_TAMANHO[category.name] === 'unico' && 'Único'}
                              {CATEGORIA_TIPO_TAMANHO[category.name] === 'sale' && 'Sale / Promocional'}
                              {!CATEGORIA_TIPO_TAMANHO[category.name] && 'Calçados'}
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setCategoryToDelete(category);
                              setOpenDeleteCategoryDialog(true);
                            }}
                            className="text-red-400 hover:text-red-300 hover:bg-red-900/20 w-fit xs:w-auto text-xs sm:text-sm"
                          >
                            <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1" /> Excluir
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="mt-6">
                <Button
                  variant="outline"
                  onClick={() => {
                    setOpenCategoryDialog(false);
                    setNewCategoryName("");
                    setSelectedTipoTamanho("calcados");
                  }}
                  className="w-full border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white text-sm sm:text-base"
                >
                  Fechar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={openDeleteCategoryDialog} onOpenChange={setOpenDeleteCategoryDialog}>
            <DialogContent className="w-[90vw] sm:w-full max-w-md bg-gray-900 text-white border-gray-800 p-4 sm:p-6">
              <DialogHeader className="mb-3">
                <DialogTitle className="text-white text-lg sm:text-xl font-bold text-red-400">
                  Excluir Categoria
                </DialogTitle>
              </DialogHeader>

              <div className="py-2 sm:py-4">
                <p className="text-gray-300 text-sm sm:text-base">
                  Tem certeza que deseja excluir a categoria <span className="font-bold text-white">"{categoryToDelete?.name}"</span>?
                </p>
                <p className="text-xs sm:text-sm text-gray-400 mt-2">
                  Esta ação não poderá ser desfeita.
                </p>
              </div>

              <DialogFooter className="flex-col xs:flex-row gap-2 mt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setOpenDeleteCategoryDialog(false);
                    setCategoryToDelete(null);
                  }}
                  className="w-full xs:w-auto border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white text-sm sm:text-base"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleDeleteCategory}
                  variant="destructive"
                  className="w-full xs:w-auto bg-red-600 hover:bg-red-700 text-sm sm:text-base"
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Excluir
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Loading state */}
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
          ) : (
            <>
              {/* Grid de Produtos */}
              <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {currentProducts.length === 0 ? (
                  <Card className="col-span-1 xs:col-span-2 lg:col-span-3 bg-gray-900/50 backdrop-blur-sm border-gray-800">
                    <CardContent className="p-6 sm:p-8 text-center">
                      {searchTerm || showSoldOutOnly ? (
                        <>
                          <p className="text-gray-400 text-sm sm:text-base">
                            {showSoldOutOnly
                              ? "Nenhum produto esgotado encontrado."
                              : `Nenhum produto encontrado para "${searchTerm}"`}
                          </p>
                          <Button
                            onClick={() => {
                              setSearchTerm("");
                              setShowSoldOutOnly(false);
                            }}
                            variant="outline"
                            className="mt-4 border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white text-sm sm:text-base"
                          >
                            <X className="w-4 h-4 mr-2" /> Limpar filtros
                          </Button>
                        </>
                      ) : (
                        <>
                          <p className="text-gray-400 text-sm sm:text-base">Nenhum produto cadastrado ainda.</p>
                          <Button
                            onClick={() => {
                              resetForm();
                              setOpen(true);
                            }}
                            className="mt-4 bg-white text-black hover:bg-gray-200 text-sm sm:text-base"
                          >
                            <Plus className="w-4 h-4 mr-2" /> Adicionar Primeiro Produto
                          </Button>
                        </>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  currentProducts.map((p) => {
                    const hasActiveDiscount = p.discount_price && p.discount_price > 0 && p.discount_price < p.price;
                    const discountPct = hasActiveDiscount
                      ? calculateDiscountPercentage(p.price, p.discount_price)
                      : 0;

                    const allProductImages = p.all_images || [];

                    return (
                      <Card key={p.id} className="group overflow-hidden bg-gray-900/50 backdrop-blur-sm border-gray-800 hover:border-gray-700 transition-all duration-300">
                        <CardContent className="p-0">
                          <div className="flex flex-col h-full">
                            <div className="relative aspect-square w-full overflow-hidden bg-gray-800">
                              {allProductImages.length > 0 ? (
                                <>
                                  <img
                                    src={allProductImages[0]}
                                    alt={p.name}
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                    loading="lazy"
                                  />
                                  {allProductImages.length > 1 && (
                                    <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                                      <ImageIcon className="w-3 h-3" />
                                      <span>{allProductImages.length}</span>
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <span className="text-gray-400 text-xs sm:text-sm">Sem imagem</span>
                                </div>
                              )}

                              {/* Badges no canto superior direito */}
                              <div className="absolute top-2 right-2 flex flex-col gap-1">
                                {p.is_imported && (
                                  <Badge
                                    variant="outline"
                                    className="text-xs px-2 py-1 bg-blue-900/30 border-blue-700 text-blue-300"
                                  >
                                    ✈️ IMPORTADO
                                  </Badge>
                                )}
                                {p.is_sold_out ? (
                                  <Badge
                                    variant="destructive"
                                    className="text-xs px-2 py-1 bg-gray-900/90 border border-gray-700"
                                  >
                                    ESGOTADO
                                  </Badge>
                                ) : hasActiveDiscount && (
                                  <Badge
                                    variant="destructive"
                                    className="text-xs px-2 py-1"
                                  >
                                    -{discountPct}%
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="flex-1 p-3 sm:p-4">
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="font-semibold text-sm sm:text-base text-white line-clamp-2 flex-1">
                                  {p.name}
                                </h3>
                                <div className="flex gap-1 shrink-0">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 sm:h-8 sm:w-8 text-gray-400 hover:text-white hover:bg-gray-800"
                                    onClick={() => {
                                      openEdit(p);
                                      if (windowWidth < 1024) setSidebarOpen(false);
                                    }}
                                  >
                                    <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 sm:h-8 sm:w-8 text-red-400 hover:text-red-300 hover:bg-red-900/20"
                                    onClick={() => removeProduct(p.id)}
                                    disabled={deletingId === p.id}
                                  >
                                    {deletingId === p.id ? (
                                      <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                                    ) : (
                                      <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                    )}
                                  </Button>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                                <span className="text-xs text-gray-400 bg-gray-800/50 px-2 py-1 rounded-full">
                                  {p.categories?.name || "Sem categoria"}
                                </span>
                                {p.is_sold_out && (
                                  <span className="text-xs bg-red-900/50 text-red-300 px-2 py-1 rounded-full">
                                    Sem estoque
                                  </span>
                                )}
                              </div>

                              <div className="mt-2 space-y-1">
                                {p.is_sold_out ? (
                                  <span className="text-sm text-gray-400 italic">
                                    Produto indisponível
                                  </span>
                                ) : hasActiveDiscount ? (
                                  <>
                                    <div className="flex items-baseline gap-2">
                                      <span className="text-lg sm:text-xl font-bold text-white">
                                        R$ {formatPriceDisplay(p.discount_price)}
                                      </span>
                                      <span className="text-xs sm:text-sm line-through text-gray-500">
                                        R$ {formatPriceDisplay(p.price)}
                                      </span>
                                    </div>
                                  </>
                                ) : (
                                  <span className="text-lg sm:text-xl font-bold text-white">
                                    R$ {formatPriceDisplay(p.price)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>

              {/* Paginação */}
              {renderPagination()}

              {/* Status Bar */}
              <div className="mt-6 sm:mt-8 pt-4 border-t border-gray-800 flex flex-col xs:flex-row justify-between items-start xs:items-center gap-3 text-xs sm:text-sm text-gray-400">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    Total: <span className="font-semibold text-white">{filteredProducts.length}</span> produtos
                    {filteredProducts.length !== products.length && (
                      <span className="text-gray-500 text-xs ml-1">
                        (filtrado de {products.length})
                      </span>
                    )}
                  </div>
                  <div>
                    Esgotados: <span className="font-semibold text-red-400">
                      {products.filter(p => p.is_sold_out).length}
                    </span>
                  </div>
                  <div>
                    Importados: <span className="font-semibold text-blue-400">
                      {products.filter(p => p.is_imported).length}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 xs:gap-4">
                  <span className="text-xs">
                    <span className="font-medium">Categorias:</span> {categories.length}
                  </span>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminProducts;