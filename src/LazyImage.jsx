import React, { useState, useEffect } from 'react'

const LazyImage = ({ src, alt, className = "w-full h-40 object-cover rounded" }) => {
    // State to track if image is loaded
    const [isLoaded, setIsLoaded] = useState(false)

    // State to track if blur should be removed (after 4 seconds)
    const [isBlurred, setIsBlurred] = useState(true)

    // useEffect to handle blur removal after 4 seconds
    useEffect(() => {
        // Only start timer when image is loaded
        if (isLoaded) {
            // Set timer for 4 seconds
            const blurTimer = setTimeout(() => {
                setIsBlurred(false)
            }, 4000)

            // Cleanup function to clear timer when component unmounts or dependencies change
            return () => {
                clearTimeout(blurTimer)
            }
        }
    }, [isLoaded])

    // Handle image load event
    const handleImageLoad = () => {
        setIsLoaded(true)
    }

    // Handle image error
    const handleImageError = (e) => {
        e.target.style.display = 'none'
    }

    return (
        <img
            src={src}
            alt={alt}
            onLoad={handleImageLoad}
            onError={handleImageError}
            className={className}
            style={{
                // Smooth transition for blur effect
                filter: isBlurred ? 'blur(10px)' : 'blur(0px)',
                transition: 'filter 0.5s ease-in-out'
            }}
        />
    )
}

export default LazyImage
