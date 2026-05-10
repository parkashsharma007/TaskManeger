import React, { useState, useEffect, useCallback } from 'react'
import LazyImage from './LazyImage'
import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'

const API_URL = 'https://taskmaneger-backend-ko5q.onrender.com/users'

const getProductId = (product) => product?._id || product?.id

const parseApiError = async (response, fallbackMessage) => {
    let data = null
    try {
        data = await response.json()
    } catch {
        data = null
    }

    if (!response.ok) {
        throw new Error(data?.message || data?.error || fallbackMessage)
    }

    return data
}

const requestProductApi = async (path, options = {}, fallbackMessage = 'Request failed') => {
    const token = localStorage.getItem('token')
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
    })

    return parseApiError(response, fallbackMessage)
}

const Product = ({ newProducts, setNewProducts }) => {
    const location = useLocation()
    const productSource = location.state?.source || 'db'
    const [products, setProducts] = useState(newProducts || [])
    const [editId, setEditId] = useState(null)
    const [editData, setEditData] = useState({})
    const [selectedItems, setSelectedItems] = useState([])
    const [loading, setLoading] = useState(false)
    const [viewProduct, setViewProduct] = useState(null)
    const [searching, setSearching] = useState("")
    const [debounceSearch, setDebouncesearch] = useState("")
    const [sortBy, setSortBy] = useState('title')
    const [sortOrder, setSortOrder] = useState('asc')
    const [dataLoading, setDataLoading] = useState(false)

    console.log(`>>22>>>products`, products);


    // useEffect(() => {
    //     fetchProductsFromDB()
    // }, [])


    const handleAddToCart = async (product) => {
        try {
            const token = localStorage.getItem('token')
            await fetch(`${API_URL}/cartUser/addone`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    title: product.title,
                    price: product.price,
                    category: product.category
                })
            })

            alert('Added to cart ✅')

        } catch (err) {
            console.log(err.message)
        }
    }


    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncesearch(searching)
        }, 500)
        return () => clearTimeout(timer)
    }, [searching])


    const fetchProductsFromDB = useCallback(async () => {
        try {
            setDataLoading(true)
            const token = localStorage.getItem("token");
            console.log(`>>>>>debounceSearch`, debounceSearch);

            const response = await fetch(
                `${API_URL}/users/all?searching=${debounceSearch}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            console.log(`>>>>>respose`, response);

            if (!response.ok) throw new Error('Failed to fetch products from database')
            const data = await response.json()
            console.log(`>>>>>data`, data);

            setProducts(data)
            setNewProducts(data)

            // Show loader for 3 seconds
            // setTimeout(() => {
            //     setDataLoading(false)
            //     isFetching.current = false
            // }, 3000)
        } catch (err) {
            console.error('Error fetching from database:', err)
        } finally {
            setDataLoading(false)
        }
    }, [debounceSearch, setNewProducts])

    useEffect(() => {
        if (productSource !== 'selected') {
            fetchProductsFromDB()
        }
    }, [fetchProductsFromDB, productSource])

    useEffect(() => {
        if (productSource === 'selected') {
            setProducts(newProducts)
            setDataLoading(false)
        }
    }, [newProducts, productSource])

    const handleEditStart = (product) => {
        setEditId(getProductId(product))
        setEditData({ ...product })
    }

    // Cancel edit mode
    const handleEditCancel = () => {
        setEditId(null)
        setEditData({})
    }

    // Update input field value during edit
    const handleEditChange = (e) => {
        const { name, value } = e.target
        setEditData({
            ...editData,
            [name]: name === 'price' || name === 'rate' || name === 'count'
                ? Number(value)
                : value
        })
    }

    // Save product changes to database
    const handleUpdateProduct = async () => {
        if (!editId) return

        try {
            setLoading(true)

            console.log('Updating product with ID:', editId)
            console.log('Updated data:', editData)

            // Clean edit data - only send allowed fields
            const cleanData = {
                title: editData.title,
                price: editData.price ? Number(editData.price) : undefined,
                category: editData.category,
                description: editData.description,
                image: editData.image,
                rating: editData.rating,
                status: editData.status
            }

            const updatedProduct = await requestProductApi(`/update/${editId}`, {
                method: 'PATCH',
                body: JSON.stringify(cleanData)
            }, 'Failed to update product')
            console.log('Product updated successfully:', updatedProduct)

            const updatedList = products.map(item =>
                getProductId(item) === editId ? updatedProduct : item
            )
            setProducts(updatedList)
            setNewProducts(updatedList)

            setEditId(null)
            setEditData({})
            alert('Product updated successfully')
        } catch (err) {
            console.error('Update error:', err)
            alert('Error updating product: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    // Soft delete - Mark product as inactive
    const handleSoftDelete = async (product) => {
        try {
            setLoading(true)
            const productId = getProductId(product)

            const updatedProduct = await requestProductApi(`/delete/${productId}`, {
                method: 'DELETE'
            }, 'Failed to soft delete product')
            console.log('Product soft deleted (marked inactive):', updatedProduct)

            const updatedList = products.map(item =>
                getProductId(item) === productId ? updatedProduct : item
            )
            setProducts(updatedList)
            setNewProducts(updatedList)
            alert('Product marked as inactive')
        } catch (err) {
            console.error('Soft delete error:', err)
            alert('Error marking product as inactive: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    // Hard delete - Permanently remove product from database
    const handlePermanentDelete = async (product) => {
        if (!window.confirm('Are you sure? This will permanently delete the product! This action cannot be undone.')) {
            return
        }

        try {
            setLoading(true)
            const productId = getProductId(product)

            const deletedProduct = await requestProductApi(`/permanent-delete/${productId}`, {
                method: 'DELETE'
            }, 'Failed to permanently delete product')
            console.log('Product permanently deleted:', deletedProduct)

            const updatedList = products.filter(item =>
                getProductId(item) !== productId
            )
            setProducts(updatedList)
            setNewProducts(updatedList)
            alert('Product permanently deleted')
        } catch (err) {
            console.error('Hard delete error:', err)
            alert('Error permanently deleting product: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    // Select/deselect a product for bulk operations
    const handleSelectItem = (productId) => {
        if (selectedItems.includes(productId)) {
            setSelectedItems(selectedItems.filter(id => id !== productId))
        } else {
            setSelectedItems([...selectedItems, productId])
        }
    }

    // Select all products
    const handleSelectAll = () => {
        const allIds = displayProducts.map(item => getProductId(item))
        setSelectedItems(allIds)
    }

    // Clear all selections
    const handleClearSelection = () => {
        setSelectedItems([])
    }

    // Soft delete selected products (bulk operation)
    const handleBulkSoftDelete = async () => {
        if (selectedItems.length === 0) {
            alert('Please select at least one product')
            return
        }

        try {
            setLoading(true)

            console.log('Bulk soft deleting', selectedItems.length, 'products')

            await Promise.all(
                selectedItems.map((productId) =>
                    requestProductApi(`/delete/${productId}`, {
                        method: 'DELETE'
                    }, `Failed to soft delete product ${productId}`)
                )
            )

            console.log('Bulk soft delete completed')

            const updatedList = products.map(item => {
                const id = getProductId(item)
                if (selectedItems.includes(id)) {
                    return { ...item, isActive: false, status: 'inactive' }
                }
                return item
            })
            setProducts(updatedList)
            setNewProducts(updatedList)
            setSelectedItems([])
            alert('Selected products marked as inactive')
        } catch (err) {
            console.error('Bulk soft delete error:', err)
            alert('Error marking products as inactive: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    // Hard delete selected products (bulk operation)
    const handleBulkHardDelete = async () => {
        if (selectedItems.length === 0) {
            alert('Please select at least one product')
            return
        }

        if (!window.confirm(`Are you sure? ${selectedItems.length} product(s) will be permanently deleted! This cannot be undone.`)) {
            return
        }

        try {
            setLoading(true)

            console.log('Bulk hard deleting', selectedItems.length, 'products')

            await Promise.all(
                selectedItems.map((productId) =>
                    requestProductApi(`/permanent-delete/${productId}`, {
                        method: 'DELETE'
                    }, `Failed to permanently delete product ${productId}`)
                )
            )

            console.log('Bulk hard delete completed')

            const updatedList = products.filter(item => {
                const id = getProductId(item)
                return !selectedItems.includes(id)
            })
            setProducts(updatedList)
            setNewProducts(updatedList)
            setSelectedItems([])
            alert('Selected products permanently deleted')
        } catch (err) {
            console.error('Bulk hard delete error:', err)
            alert('Error permanently deleting products: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    // Restore selected products to active status (bulk operation)
    const handleBulkRestore = async () => {
        if (selectedItems.length === 0) {
            alert('Please select at least one product')
            return
        }

        try {
            setLoading(true)

            console.log('Bulk restoring', selectedItems.length, 'products')

            await Promise.all(
                selectedItems.map((productId) =>
                    requestProductApi(`/update/${productId}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: 'active' })
                    }, `Failed to restore product ${productId}`)
                )
            )

            console.log('Bulk restore completed')

            const updatedList = products.map(item => {
                const id = getProductId(item)
                if (selectedItems.includes(id)) {
                    return { ...item, status: 'active', isActive: true }
                }
                return item
            })
            setProducts(updatedList)
            setNewProducts(updatedList)
            setSelectedItems([])
            alert('Selected products restored to active')
        } catch (err) {
            console.error('Bulk restore error:', err)
            alert('Error restoring products: ' + err.message)
        } finally {
            setLoading(false)
        }
    }

    const displayProducts = useMemo(() => {
        let sorted = [...newProducts]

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
    }, [newProducts, sortBy, sortOrder])

    return (
        <div className="p-6">

            <input
                type="text"
                placeholder="Search product..."
                value={searching}
                onChange={(e) => setSearching(e.target.value)}
                className="border p-2 mb-4 w-full rounded"
            />

            {/* Sorting Controls */}
            <div className="bg-gray-100 p-4 rounded mb-4 border border-gray-300">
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

            <h1 className="text-3xl font-bold mb-4">
                Database Products
                <span className="text-lg font-normal text-gray-600 ml-2">
                    ({displayProducts.length} of {newProducts.length})
                </span>
            </h1>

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
                            {viewProduct.updatedAt && <p><b>Updated:</b> {new Date(viewProduct.updatedAt).toLocaleString()}</p>}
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

            {newProducts.length > 0 && (
                <div className="flex gap-2 mb-6 flex-wrap">
                    <button
                        onClick={handleSelectAll}
                        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
                    >
                        Select All
                    </button>

                    <button
                        onClick={handleClearSelection}
                        className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 transition"
                    >
                        Clear
                    </button>

                    <button
                        onClick={handleBulkSoftDelete}
                        disabled={selectedItems.length === 0 || loading}
                        className="bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700 transition disabled:opacity-50"
                    >
                        Bulk Soft Delete ({selectedItems.length})
                    </button>

                    <button
                        onClick={handleBulkHardDelete}
                        disabled={selectedItems.length === 0 || loading}
                        className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition disabled:opacity-50"
                    >
                        Bulk Hard Delete ({selectedItems.length})
                    </button>

                    <button
                        onClick={handleBulkRestore}
                        disabled={selectedItems.length === 0 || loading}
                        className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition disabled:opacity-50"
                    >
                        Bulk Restore ({selectedItems.length})
                    </button>

                    {loading && <span className="text-blue-600 font-bold">Processing...</span>}
                </div>
            )}

            {dataLoading ? (
                <div className="flex justify-center items-center py-12">
                    <div className="text-center">
                        <div className="inline-block animate-spin">
                            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full"></div>
                        </div>
                        <p className="mt-4 text-lg font-semibold text-blue-600">Loading products...</p>
                    </div>
                </div>
            ) : products.length === 0 ? (
                <div className="bg-yellow-100 p-4 rounded text-yellow-700 text-center">
                    No products found. Please add products from Home page.
                </div>
            ) : (
                <div className="space-y-4">
                    {displayProducts.length === 0 ? (
                        <div className="bg-gray-100 p-4 rounded text-center text-gray-600">
                            No products match your filters.
                        </div>
                    ) : (
                        displayProducts.map((product) => {
                            const productId = getProductId(product)
                            const isSelected = selectedItems.includes(productId)
                            const isEditing = editId === productId

                            return (
                                <div
                                    key={productId}
                                    className={`border-2 p-4 rounded transition ${isSelected
                                        ? 'border-blue-500 bg-blue-50'
                                        : 'border-gray-300 bg-white'
                                        }`}
                                >
                                    {/* Checkbox for bulk operations */}
                                    <div className="flex items-center gap-3 mb-3">
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => handleSelectItem(productId)}
                                            className="w-5 h-5 cursor-pointer"
                                        />
                                        <h2 className="text-xl font-bold flex-1">{product.title}</h2>
                                    </div>

                                    {/* Product details - Edit mode or View mode */}
                                    {isEditing ? (
                                        // EDIT MODE
                                        <div className="bg-yellow-50 p-4 rounded space-y-3 ml-8">
                                            <div>
                                                <label className="block font-bold mb-1">Title:</label>
                                                <input
                                                    type="text"
                                                    name="title"
                                                    value={editData.title || ''}
                                                    onChange={handleEditChange}
                                                    className="border p-2 w-full rounded"
                                                />
                                            </div>

                                            <div>
                                                <label className="block font-bold mb-1">Price:</label>
                                                <input
                                                    type="number"
                                                    name="price"
                                                    value={editData.price || ''}
                                                    onChange={handleEditChange}
                                                    className="border p-2 w-full rounded"
                                                />
                                            </div>

                                            <div>
                                                <label className="block font-bold mb-1">Description:</label>
                                                <textarea
                                                    name="description"
                                                    value={editData.description || ''}
                                                    onChange={handleEditChange}
                                                    className="border p-2 w-full rounded"
                                                    rows="3"
                                                />
                                            </div>

                                            <div>
                                                <label className="block font-bold mb-1">Category:</label>
                                                <input
                                                    type="text"
                                                    name="category"
                                                    value={editData.category || ''}
                                                    onChange={handleEditChange}
                                                    className="border p-2 w-full rounded"
                                                />
                                            </div>

                                            <div className="flex gap-2">
                                                <button
                                                    onClick={handleUpdateProduct}
                                                    disabled={loading}
                                                    className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition disabled:opacity-50"
                                                >
                                                    Save
                                                </button>
                                                <button
                                                    onClick={handleEditCancel}
                                                    className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        // VIEW MODE
                                        <>
                                            <div className="text-sm space-y-1 ml-8 mb-3">
                                                <p><b>Price:</b> Rs{product.price}</p>
                                                <p><b>Category:</b> {product.category}</p>
                                                <p><b>Description:</b> {product.description?.substring(0, 80)}...</p>
                                                <p>
                                                    <b>Rating:</b> {product.rating?.rate}
                                                    <span className="text-gray-500"> ({product.rating?.count} reviews)</span>
                                                </p>
                                                <p>
                                                    <b>Status:</b>
                                                    <span className={`ml-2 px-2 py-1 rounded text-white text-xs ${product.status === 'active' ? 'bg-green-500' : 'bg-gray-500'
                                                        }`}>
                                                        {product.status}
                                                    </span>
                                                </p>
                                            </div>

                                            {/* Action buttons for individual product */}
                                            <div className="flex gap-2 flex-wrap ml-8">
                                                <button
                                                    onClick={() => setViewProduct(product)}
                                                    className="bg-info-500 text-white px-3 py-1 rounded hover:bg-sky-600 transition text-sm bg-sky-500"
                                                >
                                                    View Details
                                                </button>

                                                <button
                                                    onClick={() => handleAddToCart(product)}
                                                    className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 transition text-sm"
                                                >
                                                    Add to Cart
                                                </button>

                                                {product.status === 'active' && (
                                                    <button
                                                        onClick={() => handleEditStart(product)}
                                                        className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 transition text-sm"
                                                    >
                                                        Edit
                                                    </button>
                                                )}

                                                <button
                                                    onClick={() => handleSoftDelete(product)}
                                                    disabled={loading}
                                                    className="bg-orange-500 text-white px-3 py-1 rounded hover:bg-orange-600 transition text-sm disabled:opacity-50"
                                                >
                                                    Soft Delete
                                                </button>

                                                <button
                                                    onClick={() => handlePermanentDelete(product)}
                                                    disabled={loading}
                                                    className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition text-sm disabled:opacity-50"
                                                >
                                                    Hard Delete
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )
                        })
                    )}


                </div>
            )}
        </div>
    )
}

export default Product
