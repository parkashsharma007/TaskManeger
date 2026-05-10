import React, { useState, useEffect, useMemo } from 'react'
import LazyImage from './LazyImage'

const API_URL = 'https://taskmaneger-backend-ko5q.onrender.com/users'

const Home = ({ data }) => {
    // State variables
    const [products, setProducts] = useState(data)
    const [selectedIds, setSelectedIds] = useState([])
    const [showForm, setShowForm] = useState(false)
    const [loading, setLoading] = useState(false)
    const [dataLoading, setDataLoading] = useState(false)
    const [viewProduct, setViewProduct] = useState(null)
    const [newProductForm, setNewProductForm] = useState({
        title: '',
        price: '',
        description: '',
        category: '',
    })
    // Sorting & Filtering states
    const [sortBy, setSortBy] = useState('title')
    const [sortOrder, setSortOrder] = useState('asc')
    const [searchTerm, setSearchTerm] = useState('')

    console.log(`>>>>>homw>>>products`, products);

    useEffect(() => {
        setDataLoading(true)
        const loaderTimer = setTimeout(() => {
            setDataLoading(false)
        }, 3000)
        return () => clearTimeout(loaderTimer)
    }, [])

    // Select/deselect one product
    const handleSelect = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(item => item !== id))
        } else {
            setSelectedIds([...selectedIds, id])
        }
    }

    // Select all products
    const handleSelectAll = () => {
        const allIds = products.map(item => item.id)
        setSelectedIds(allIds)
    }

    // Clear all selections
    const handleClear = () => {
        setSelectedIds([])
    }

    // Add product form handle
    const handleAddProduct = () => {
        if (!newProductForm.title || !newProductForm.price) {
            alert('Title and Price are required')
            return
        }

        const newProduct = {
            id: products.length + 1,
            title: newProductForm.title,
            price: Number(newProductForm.price),
            description: newProductForm.description,
            category: newProductForm.category,
            rating: { rate: 0, count: 0 },
            status: 'active'
        }

        setProducts([...products, newProduct])
        setNewProductForm({ title: '', price: '', description: '', category: '' })
        setShowForm(false)
    }

    // Add selected products to databases
    const handleAddToDB = async () => {
        if (selectedIds.length === 0) {
            alert('Please select at least one product')
            return
        }

        try {
            setLoading(true)
            const selectedProducts = products.filter(p => selectedIds.includes(p.id))

            console.log('Sending products to database:', selectedProducts)

            // Parallel API calls using Promise.all() - much faster!
            const promises = selectedProducts.map(async (product) => {
                console.log('Adding product:', product.title)

                // Clean product data - remove MongoDB fields
                const cleanProduct = {
                    id: product.id,
                    title: product.title,
                    price: product.price,
                    description: product.description || '',
                    category: product.category,
                    image: product.image || 'https://via.placeholder.com/150',
                    rating: product.rating || { rate: 0, count: 0 },
                    status: product.status || 'active'
                }

                const token = localStorage.getItem('token')
                const response = await fetch(`${API_URL}/add`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(cleanProduct)
                })

                const responseText = await response.text()
                if (!response.ok) throw new Error('Failed to add product: ' + responseText)
                return responseText
            })

            // Wait for all API calls to complete together
            await Promise.all(promises)

            alert('Products saved to database successfully')
            setSelectedIds([])
        } catch (err) {
            console.error('Error:', err)
            alert('Error: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    // Memoized filtered products - prevents unnecessary recalculations
    const filteredProducts = useMemo(() => {
        return products.filter(product =>
            product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.description.toLowerCase().includes(searchTerm.toLowerCase())
        )
    }, [products, searchTerm])

    // Memoized sorted and filtered products
    const displayedProducts = useMemo(() => {
        let sorted = [...filteredProducts]

        switch (sortBy) {
            case 'price':
                sorted.sort((a, b) => {
                    return sortOrder === 'asc' ? a.price - b.price : b.price - a.price
                })
                break
            case 'title':
                sorted.sort((a, b) => {
                    const titleA = (a.title || '').toLowerCase()
                    const titleB = (b.title || '').toLowerCase()
                    return sortOrder === 'asc'
                        ? titleA.localeCompare(titleB)
                        : titleB.localeCompare(titleA)
                })
                break
            case 'count':
                sorted.sort((a, b) => {
                    const countA = a.rating?.count || 0
                    const countB = b.rating?.count || 0
                    return sortOrder === 'asc' ? countA - countB : countB - countA
                })
                break
            default:
                break
        }

        return sorted
    }, [filteredProducts, sortBy, sortOrder])

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold mb-6">Fake Store Products</h1>

            {/* Frontend Search */}
            <div className="mb-4">
                <input
                    type="text"
                    placeholder="Search by title, category, or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="border p-3 w-full rounded bg-blue-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
            </div>

            {/* Sorting Controls */}
            <div className="bg-gray-100 p-4 rounded mb-6 border border-gray-300">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block font-bold mb-2 text-gray-700">Sort By:</label>
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="border p-2 w-full rounded bg-white cursor-pointer"
                        >
                            <option value="title">Title (A-Z)</option>
                            <option value="price">Price</option>
                            <option value="count">Reviews Count</option>
                        </select>
                    </div>

                    <div>
                        <label className="block font-bold mb-2 text-gray-700">Order:</label>
                        <select
                            value={sortOrder}
                            onChange={(e) => setSortOrder(e.target.value)}
                            className="border p-2 w-full rounded bg-white cursor-pointer"
                        >
                            <option value="asc">Ascending (↑)</option>
                            <option value="desc">Descending (↓)</option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="flex gap-2 mb-6 flex-wrap">
                <button onClick={handleSelectAll} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                    Select All ({selectedIds.length})
                </button>

                <button onClick={handleClear} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                    Clear
                </button>

                <button
                    onClick={() => setShowForm(true)}
                    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                >
                    Add Product
                </button>

                <button
                    onClick={handleAddToDB}
                    disabled={selectedIds.length === 0 || loading}
                    className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 disabled:opacity-50"
                >
                    Add to Database ({selectedIds.length})
                </button>

                {loading && <span className="text-blue-600 font-bold">Processing...</span>}
            </div>

            {/* Add Product Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full">
                        <h2 className="text-2xl font-bold mb-4">Add New Product</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block font-bold mb-2">Title (required)</label>
                                <input
                                    type="text"
                                    placeholder="Product title"
                                    value={newProductForm.title}
                                    onChange={(e) => setNewProductForm({ ...newProductForm, title: e.target.value })}
                                    className="border p-2 w-full rounded"
                                />
                            </div>
                            <div>
                                <label className="block font-bold mb-2">Price (required)</label>
                                <input
                                    type="number"
                                    placeholder="Product price"
                                    value={newProductForm.price}
                                    onChange={(e) => setNewProductForm({ ...newProductForm, price: e.target.value })}
                                    className="border p-2 w-full rounded"
                                />
                            </div>
                            <div>
                                <label className="block font-bold mb-2">Description (optional)</label>
                                <textarea
                                    placeholder="Product description"
                                    value={newProductForm.description}
                                    onChange={(e) => setNewProductForm({ ...newProductForm, description: e.target.value })}
                                    className="border p-2 w-full rounded"
                                    rows="3"
                                />
                            </div>
                            <div>
                                <label className="block font-bold mb-2">Category (optional)</label>
                                <input
                                    type="text"
                                    placeholder="Product category"
                                    value={newProductForm.category}
                                    onChange={(e) => setNewProductForm({ ...newProductForm, category: e.target.value })}
                                    className="border p-2 w-full rounded"
                                />
                            </div>
                            <div className="flex gap-2 pt-4">
                                <button
                                    onClick={handleAddProduct}
                                    className="flex-1 bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                                >
                                    Add Product
                                </button>
                                <button
                                    onClick={() => setShowForm(false)}
                                    className="flex-1 bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* View Product Modal */}
            {viewProduct && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white p-6 rounded-lg shadow-lg max-w-2xl w-full max-h-screen overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-2xl font-bold">Product Details</h2>
                            <button
                                onClick={() => setViewProduct(null)}
                                className="text-gray-500 hover:text-gray-700 text-2xl font-bold cursor-pointer"
                            >
                                ×
                            </button>
                        </div>
                        <div className="space-y-3 text-sm">
                            {viewProduct.id && <p><b>ID:</b> {viewProduct.id}</p>}
                            {viewProduct.title && <p><b>Title:</b> {viewProduct.title}</p>}
                            {viewProduct.price && <p><b>Price:</b> Rs {viewProduct.price}</p>}
                            {viewProduct.category && <p><b>Category:</b> {viewProduct.category}</p>}
                            {viewProduct.description && <p><b>Description:</b> {viewProduct.description}</p>}
                            {viewProduct.image && viewProduct.image !== 'https://via.placeholder.com/150' && (
                                <div><b>Image:</b><br /><LazyImage src={viewProduct.image} alt="product" className="w-40 h-40 object-cover mt-2 rounded" /></div>
                            )}
                            {viewProduct.rating && (
                                <p><b>Rating:</b> {viewProduct.rating.rate} ({viewProduct.rating.count} reviews)</p>
                            )}
                            {viewProduct.status && <p><b>Status:</b> <span className={`px-2 py-1 rounded text-white text-xs ${viewProduct.status === 'active' ? 'bg-green-500' : 'bg-gray-500'}`}>{viewProduct.status}</span></p>}
                            {viewProduct._id && <p><b>Database ID:</b> {viewProduct._id}</p>}
                            {viewProduct.createdAt && <p><b>Created:</b> {new Date(viewProduct.createdAt).toLocaleString()}</p>}
                        </div>
                        <button
                            onClick={() => setViewProduct(null)}
                            className="mt-4 w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Conditional Rendering - No products found */}
            {dataLoading ? (
                <div className="flex justify-center items-center py-12">
                    <div className="text-center">
                        <div className="inline-block animate-spin">
                            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full"></div>
                        </div>
                        <p className="mt-4 text-lg font-semibold text-blue-600">Loading products...</p>
                    </div>
                </div>
            ) : displayedProducts.length === 0 ? (
                <div className="bg-yellow-100 p-6 rounded text-center text-yellow-700 text-lg font-semibold">
                    No products found matching your search criteria.
                </div>
            ) : (
                <>
                    <div className="text-sm text-gray-600 mb-4">
                        Showing <b>{displayedProducts.length}</b> of <b>{displayedProducts.length}</b> products
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {displayedProducts.map((product) => {
                            const isSelected = selectedIds.includes(product.id)
                            return (
                                <div
                                    key={product.id}
                                    className={`border-2 p-4 rounded transition ${isSelected ? 'border-green-500 bg-green-50' : 'border-gray-300 bg-white'
                                        } max-h-64 overflow-hidden flex flex-col`}
                                >
                                    <div className="flex items-start gap-3 mb-3">
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => handleSelect(product.id)}
                                            className="w-5 h-5 mt-1 cursor-pointer flex-shrink-0"
                                        />
                                        <h3 className="font-bold text-sm flex-1 line-clamp-2">{product.title}</h3>
                                    </div>

                                    <div className="text-xs space-y-1 ml-8 mb-3 flex-1 overflow-hidden">
                                        <p><b>Price:</b> Rs {product.price}</p>
                                        <p><b>Category:</b> {product.category}</p>
                                        {product.rating && (
                                            <p><b>Rating:</b> {product.rating.rate} ({product.rating.count})</p>
                                        )}
                                        <p className="text-gray-600 line-clamp-1">{product.description}</p>
                                    </div>

                                    <button
                                        onClick={() => setViewProduct(product)}
                                        className="w-full bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 text-xs mt-auto"
                                    >
                                        View Details
                                    </button>
                                </div>
                            )
                        })}
                    </div>


                </>
            )}
        </div>
    )
}

export default Home
