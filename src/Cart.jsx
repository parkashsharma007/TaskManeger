import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAuthHeaders, readApiResponse } from './utils/auth'


const API_URL = 'https://taskmaneger-backend-ko5q.onrender.com'

const Cart = () => {
    const navigate = useNavigate()

    const [cart, setCart] = useState([])

    const fetchCart = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/cartUser/getall`, {
                headers: getAuthHeaders()
            })

            const data = await readApiResponse(res, navigate)
            setCart(data)
        } catch (err) {
            console.error('Cart fetch error:', err.message)
        }
    }, [navigate])

    useEffect(() => {
        const loadCart = async () => {
            await fetchCart()
        }

        loadCart()
    }, [fetchCart])

    const fetchdelete = async (id) => {
        try {
            const res = await fetch(`${API_URL}/cartUser/delete/${id}`, {
                method: "DELETE",
                headers: getAuthHeaders()
            })
            await readApiResponse(res, navigate)
            setCart(prev => prev.filter(item => item._id !== id))
            alert('Item removed ✅')
        } catch (error) {
            console.error('Cart delete error:', error.message)
        }
    }

    return (
        <div className="min-h-screen bg-gray-100 p-6">

            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">🛒 My Cart</h1>
                <button className="bg-blue-500 text-white px-4 py-2 rounded-lg shadow">
                    Total Items: {cart.length}
                </button>
            </div>

            {/* Empty State */}
            {cart.length === 0 ? (
                <p className="text-center text-gray-500 text-lg">No items in cart</p>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">

                    {cart.map((item) => (
                        <div
                            key={item._id}
                            className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition"
                        >
                            <h2 className="text-lg font-semibold mb-2">{item.title}</h2>

                            <p className="text-gray-600">💰 Price: ₹{item.price}</p>
                            <p className="text-gray-500 mb-3">
                                📦 Category: {item.category}
                            </p>

                            <button
                                onClick={() => fetchdelete(item._id)}
                                className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg w-full transition"
                            >
                                Delete
                            </button>
                        </div>
                    ))}

                </div>
            )}

        </div>
    )
}

export default Cart
