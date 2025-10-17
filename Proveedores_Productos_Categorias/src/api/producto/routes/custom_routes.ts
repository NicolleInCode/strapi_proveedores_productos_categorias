export default[
    {
        method: 'POST',
        path: '/api/productos/new-producto',
        handler: 'api::producto.producto.newProducto',
        config:{
            auth: false
        }
    },
    {
        method: 'GET',
        path: '/api/productos/productosMultiplesCategorias',
        handler: 'api::producto.producto.productosMultiplesCategorias',
        config:{
            auth: false
        }
    }
]