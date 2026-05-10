import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuthHeaders, getStoredToken, readApiResponse } from './utils/auth';

const Products = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [user, setUser] = useState(null);
    const [excelfile, setExcelFile] = useState(null);
    const [productImage, setProductImage] = useState(null);
    const [editingImage, setEditingImage] = useState(null);
    const [newProduct, setNewProduct] = useState({
        name: '',
        colour: '',
        price: '',
        quantity: ''
    });
    const [editingProduct, setEditingProduct] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const navigate = useNavigate();

    const playAudio = (url) => {
        if (!url) return;
        const audio = new Audio(`${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`);
        audio.play().catch((err) => console.error('Audio play error:', err));
    };

    const getSuccessMessage = (message, data) => {
        if (data?.mailSent === false) {
            return `${message}, but email was not sent: ${data.mailError || 'mail service error'}`;
        }

        return message;
    };

    //bulk upload handler

    const handlebulkuplaod = async (e) => {
        e.preventDefault();

        if (!excelfile) {
            alert('Please select an Excel file to upload');
            return;
        }
        
        try {
            const formData = new FormData();
            formData.append('file', excelfile);
            const response = await fetch('http://localhost:5000/products/upload', {
                method: 'POST',
                headers: {      

                    ...getAuthHeaders()
                },
                body: formData
            });
            const data = await readApiResponse(response, navigate);

            playAudio(data.audioUrl);
            alert(getSuccessMessage('File uploaded successfully', data));
            setExcelFile(null);
            fetchProducts(user.role);
        } catch (error) {
            alert('Error uploading file: ' + error.message);
        }
    }

    // Fetch products based on user role
    const fetchProducts = useCallback(async (role) => {
        try {
            setLoading(true);
            setError('');

            const endpoint = role === 'admin'
                ? 'http://localhost:5000/products/admin/all'
                : 'http://localhost:5000/products/all';

            const response = await fetch(endpoint, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                }
            });

            const data = await readApiResponse(response, navigate);

            // Handle both array and object with data property
            const productList = Array.isArray(data) ? data : data.data || [];
            setProducts(productList);

        } catch (err) {
            setError(err.message);
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    // Get user from localStorage and verify token
    useEffect(() => {
        const token = getStoredToken();
        const userData = localStorage.getItem('user');

        if (!token || !userData) {
            navigate('/login');
            return;
        }

        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        fetchProducts(parsedUser.role);
    }, [fetchProducts, navigate]);

    // Add new product
    const handleAddProduct = async (e) => {
        e.preventDefault();

        if (!newProduct.name || !newProduct.colour || !newProduct.price || !newProduct.quantity) {
            alert('All fields are required');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('name', newProduct.name);
            formData.append('colour', newProduct.colour);
            formData.append('price', newProduct.price);
            formData.append('quantity', newProduct.quantity);

            if (productImage) {
                formData.append('image', productImage);
            }

            const response = await fetch('http://localhost:5000/products/add', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: formData
            });

            const data = await readApiResponse(response, navigate);
            playAudio(data.audioUrl);
            alert(getSuccessMessage('Product added successfully', data));
            setNewProduct({ name: '', colour: '', price: '', quantity: '' });
            setProductImage(null);
            setShowForm(false);
            fetchProducts(user.role);
        } catch (err) {
            alert('Error adding product: ' + err.message);
        }
    };

    // Update product (only for own products or admin)
    const handleUpdateProduct = async (e) => {
        e.preventDefault();

        if (!editingProduct.name || !editingProduct.colour || !editingProduct.price || !editingProduct.quantity) {
            alert('All fields are required');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('name', editingProduct.name);
            formData.append('colour', editingProduct.colour);
            formData.append('price', editingProduct.price);
            formData.append('quantity', editingProduct.quantity);

            if (editingImage) {
                formData.append('image', editingImage);
            }

            const response = await fetch(`http://localhost:5000/products/update/${editingProduct._id}`, {
                method: 'PATCH',
                headers: getAuthHeaders(),
                body: formData
            });

            await readApiResponse(response, navigate);
            alert('Product updated successfully');
            setEditingProduct(null);
            setEditingImage(null);
            setShowForm(false);
            fetchProducts(user.role);
        } catch (err) {
            alert('Error updating product: ' + err.message);
        }
    };

    // Soft delete product (mark as inactive)
    const handleSoftDelete = async (productId) => {
        if (!window.confirm('Are you sure you want to delete this product?')) {
            return;
        }

        try {
            const response = await fetch(`http://localhost:5000/products/delete/${productId}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });

            await readApiResponse(response, navigate);
            alert('Product deleted successfully');
            fetchProducts(user.role);
        } catch (err) {
            alert('Error deleting product: ' + err.message);
        }
    };

    // Permanent delete product
    const handlePermanentDelete = async (productId) => {
        if (!window.confirm('Permanently delete this product? This cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`http://localhost:5000/products/permanent-delete/${productId}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });

            await readApiResponse(response, navigate);
            alert('Product permanently deleted');
            fetchProducts(user.role);
        } catch (err) {
            alert('Error deleting product: ' + err.message);
        }
    };

    const handleRestoreProduct = async (productId) => {
        try {
            const response = await fetch(`http://localhost:5000/products/restore/${productId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                }
            });

            const data = await readApiResponse(response, navigate);
            alert(data.message || 'Product restored successfully');
            fetchProducts(user.role);
        } catch (err) {
            alert('Error restoring product: ' + err.message);
        }
    };

    // Check if user can edit/delete a product
    const canEditDelete = (product) => {
        if (!user || !product) return false;

        const ownerId =
            typeof product.userId === 'object'
                ? product.userId?._id
                : product.userId;

        return user.role === 'admin' || user._id === ownerId;
    };

    // Handle edit button
    const handleEditClick = (product) => {
        setEditingProduct(product);
        setEditingImage(null);
        setShowForm(true);
    };

    // Reset form
    const handleResetForm = () => {
        setNewProduct({ name: '', colour: '', price: '', quantity: '' });
        setProductImage(null);
        setEditingImage(null);
        setEditingProduct(null);
        setShowForm(false);
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <p className="text-xl">Loading products...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">
                        {user?.role === 'admin' ? 'All Products (Admin)' : 'My Products'}
                    </h1>
                    <p className="text-gray-600">
                        Logged in as: <span className="font-semibold">{user?.name}</span> ({user?.role})
                    </p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
                        {error}
                    </div>
                )}

                {/* Add Product Button (Only for users) */}
                {user?.role !== 'admin' && (
                    <button
                        onClick={() => {
                            setEditingProduct(null);
                            setNewProduct({ name: '', colour: '', price: '', quantity: '' });
                            setShowForm(!showForm);
                        }}
                        className="mb-6 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                        {showForm ? 'Cancel' : 'Add New Product'}
                    </button>
                )}

                {/* Add/Edit Product Form */}
                {showForm && (user?.role !== 'admin' || editingProduct) && (
                    <div className="mb-8 p-6 bg-white rounded-lg shadow">
                        <h2 className="text-2xl font-bold mb-6">
                            {editingProduct ? 'Edit Product' : 'Add New Product'}
                        </h2>
                        <form onSubmit={editingProduct ? handleUpdateProduct : handleAddProduct}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Product Name */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Product Name
                                    </label>
                                    <input
                                        type="text"
                                        value={editingProduct ? editingProduct.name : newProduct.name}
                                        onChange={(e) => {
                                            if (editingProduct) {
                                                setEditingProduct({ ...editingProduct, name: e.target.value });
                                            } else {
                                                setNewProduct({ ...newProduct, name: e.target.value });
                                            }
                                        }}
                                        placeholder="Enter product name"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>

                                {/* Colour */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Colour
                                    </label>
                                    <input
                                        type="text"
                                        value={editingProduct ? editingProduct.colour : newProduct.colour}
                                        onChange={(e) => {
                                            if (editingProduct) {
                                                setEditingProduct({ ...editingProduct, colour: e.target.value });
                                            } else {
                                                setNewProduct({ ...newProduct, colour: e.target.value });
                                            }
                                        }}
                                        placeholder="Enter colour"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>

                                {/* Price */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Price
                                    </label>
                                    <input
                                        type="number"
                                        value={editingProduct ? editingProduct.price : newProduct.price}
                                        onChange={(e) => {
                                            if (editingProduct) {
                                                setEditingProduct({ ...editingProduct, price: e.target.value });
                                            } else {
                                                setNewProduct({ ...newProduct, price: e.target.value });
                                            }
                                        }}
                                        placeholder="Enter price"
                                        step="0.01"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>

                                {/* Quantity */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Quantity
                                    </label>
                                    <input
                                        type="number"
                                        value={editingProduct ? editingProduct.quantity : newProduct.quantity}
                                        onChange={(e) => {
                                            if (editingProduct) {
                                                setEditingProduct({ ...editingProduct, quantity: e.target.value });
                                            } else {
                                                setNewProduct({ ...newProduct, quantity: e.target.value });
                                            }
                                        }}
                                        placeholder="Enter quantity"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Product Image
                                    </label>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => {
                                            if (editingProduct) {
                                                setEditingImage(e.target.files[0] || null);
                                            } else {
                                                setProductImage(e.target.files[0] || null);
                                            }
                                        }}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                    {editingProduct?.image && !editingImage && (
                                        <img
                                            src={editingProduct.image}
                                            alt={editingProduct.name}
                                            className="mt-3 h-24 w-24 rounded-lg object-cover border"
                                        />
                                    )}
                                </div>
                            </div>

                            {/* Form Buttons */}
                            <div className="mt-6 flex gap-4">
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                                >
                                    {editingProduct ? 'Update Product' : 'Add Product'}
                                </button>

                                {/* bulk upload buttons */}

                                <button
                                    type="button"
                                    onClick={() => document.getElementById("excel").click()}
                                    className="mb-6 ml-4 px-6 py-2 bg-purple-600 text-white rounded-lg"
                                >
                                    Bulk Upload Excel
                                </button>

                                <input
                                    id="excel"
                                    type="file"
                                    accept=".xlsx,.xls"
                                    hidden
                                    onChange={(e) => setExcelFile(e.target.files[0])}
                                />

                                <button
                                    type="button"
                                    onClick={handlebulkuplaod}
                                    className="mb-6 ml-4 px-6 py-2 bg-green-600 text-white rounded-lg"
                                >
                                    Upload File
                                </button>
{/* bulk upload end */}

                                <button
                                    type="button"
                                    onClick={handleResetForm}
                                    className="px-6 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Products Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.length > 0 ? (
                        products.map((product) => (
                            <div
                                key={product._id}
                                className="bg-white rounded-lg shadow hover:shadow-lg transition p-6"
                            >
                                {/* Product Status */}
                                {product.status !== 'active' && (
                                    <div className="mb-3 inline-block px-3 py-1 bg-red-100 text-red-800 text-sm rounded-full">
                                        {product.status === 'inactive' ? 'Deleted' : product.status}
                                    </div>
                                )}

                                {/* Product Details */}
                                {product.image && (
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="mb-4 h-40 w-full rounded-lg object-cover border border-gray-200"
                                    />
                                )}
                                <h3 className="text-lg font-bold text-gray-800 mb-2">{product.name}</h3>
                                <div className="space-y-2 mb-4">
                                    <p className="text-gray-600">
                                        <span className="font-semibold">Colour:</span> {product.colour}
                                    </p>
                                    <p className="text-gray-600">
                                        <span className="font-semibold">Price:</span> Rs. {product.price}
                                    </p>
                                    <p className="text-gray-600">
                                        <span className="font-semibold">Quantity:</span> {product.quantity}
                                    </p>
                                </div>

                                Show owner info for admins
                                {/* {user?.role === 'admin' && product.userId && (
                                    <div className="mb-4 p-3 bg-blue-50 rounded">
                                        <p className="text-sm text-gray-700">
                                            <span className="font-semibold">Owner:</span> {product.userId.name}
                                        </p>
                                        <p className="text-sm text-gray-700">
                                            <span className="font-semibold">Email:</span> {product.userId.email}
                                        </p>
                                    </div>
                                )} */}

                                {/* Show created date */}
                                <p className="text-xs text-gray-500 mb-4">
                                    Created: {new Date(product.createdAt).toLocaleDateString()}
                                </p>

                                {/* Action Buttons (only if user owns it or is admin) */}
                                {canEditDelete(product) && product.status === 'active' && (
                                    <div className="flex flex-wrap gap-3">
                                        <button
                                            onClick={() => handleEditClick(product)}
                                            className="min-w-24 flex-1 rounded-2xl border border-amber-300/30 bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/20 hover:-translate-y-0.5 hover:shadow-amber-400/30"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => handleSoftDelete(product._id)}
                                            className="min-w-24 flex-1 rounded-2xl border border-rose-300/30 bg-gradient-to-r from-rose-500 to-red-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-rose-500/20 hover:-translate-y-0.5 hover:shadow-rose-400/30"
                                        >
                                            Delete
                                        </button>
                                        <button
                                            onClick={() => handlePermanentDelete(product._id)}
                                            className="min-w-36 flex-[1.25] rounded-2xl border border-red-300/30 bg-gradient-to-r from-red-700 to-red-950 px-4 py-3 text-sm font-bold leading-tight text-white shadow-lg shadow-red-900/30 hover:-translate-y-0.5 hover:shadow-red-500/30"
                                            title="Permanently delete product"
                                        >
                                            Permanent Delete
                                        </button>
                                    </div>
                                )}

                                {/* Message for deleted products */}
                                {product.status !== 'active' && (
                                    <div className="space-y-3">
                                        <p className="text-sm text-gray-500 italic">This product has been deleted</p>
                                        {canEditDelete(product) && (
                                            <div className="flex flex-wrap gap-3">
                                                <button
                                                    onClick={() => handleRestoreProduct(product._id)}
                                                    className="min-w-28 flex-1 rounded-2xl border border-emerald-300/30 bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 hover:-translate-y-0.5 hover:shadow-emerald-400/30"
                                                >
                                                    Restore
                                                </button>
                                                <button
                                                    onClick={() => handlePermanentDelete(product._id)}
                                                    className="min-w-36 flex-1 rounded-2xl border border-red-300/30 bg-gradient-to-r from-red-700 to-red-950 px-4 py-3 text-sm font-bold leading-tight text-white shadow-lg shadow-red-900/30 hover:-translate-y-0.5 hover:shadow-red-500/30"
                                                >
                                                    Permanent Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full p-8 text-center">
                            <p className="text-lg text-gray-500">
                                {user?.role === 'admin'
                                    ? 'No products found in the system'
                                    : 'You haven\'t added any products yet'}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Products;
