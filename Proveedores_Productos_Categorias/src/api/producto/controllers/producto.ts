/**
 * producto controller
 */

import { factories } from '@strapi/strapi'
import axios from 'axios';
import producto from '../routes/producto';

// const infoProducto = await axios.get('http://127.0.0.1:1337/api/productos', headers)
// const productos = infoProducto.data.data
// console.log(productos);
// console.log('Peticion axios a productos completada...')

const productoExistente = async (ctx, headers, Name, FK_proveedor) => {
    try {
        const response = await axios.get('http://127.0.0.1:1337/api/productos?populate=*', headers);
        const productos = response.data.data;
        console.log(productos)

        // Verificar si ya existe un producto con los mismos valores
        const productoDuplicado = productos.some(producto =>
            producto.Name === Name && producto.FK_proveedor.documentId === FK_proveedor
        )
        
        return productoDuplicado;
    } catch (error) {
        console.error('Error al verificar producto existente:', error);
        return ctx.internalServerError('Error al verificar el producto');
    }
};


const categoriasExistente = async (headers, FK_categorias) => {
    try {
        const categoriasError = [];
        const categoriasID = [];

        const response = await axios.get('http://127.0.0.1:1337/api/categorias', headers
        );

        const categorias = response.data.data;
        console.log("Categorías obtenidas:", categorias);

        for (let i = 0; i < FK_categorias.length; i++) {

            const categoriaEncontrada = categorias.find(categoria => 
                categoria.Name === FK_categorias[i]
            );
            console.log(`Buscando: "${FK_categorias[i]}" => Encontrada:`, categoriaEncontrada);

            if (!categoriaEncontrada) {
                categoriasError.push(FK_categorias[i]);
            } else {
                categoriasID.push(categoriaEncontrada.documentId);
            }
        }

        if (categoriasError.length > 0) {
            return { errores: categoriasError, success: false };
        } else {
            return { categorias: categoriasID, success: true };
        }

    } catch (error) {
        console.error("Error al obtener categorías:", error);
    }
};


  

const proveedorExistente = async (ctx, headers, FK_proveedor) => {
    try {
        const response = await axios.get('http://127.0.0.1:1337/api/proveedores', headers);
        const proveedores = response.data.data;

        // Mostrar todos los valores de Document encontrados
        proveedores.forEach(proveedor => {
            console.log(proveedor.Document);
        });

        // Buscar proveedor que coincida con el FK_proveedor
        const proveedorExiste = proveedores.find(proveedor => proveedor.Document === FK_proveedor);

        if (!proveedorExiste) {
            return { error: 'El proveedor no existe', success: false };
        }

        return { proveedor: proveedorExiste.documentId, success: true };

    } catch (error) {
        console.error("Error al obtener proveedores:", error);
        return { error: 'Error al obtener proveedores', success: false };
    }
}


export default factories.createCoreController('api::producto.producto',({strapi})=>({
    async newProducto(ctx){
        try {
            const token = ctx.request.headers.authorization?.split(" ")[1];
            console.log('Obtencion del token')

            const headers={
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            }

            const{Name, Description, Price, Stock, FK_proveedor, FK_categorias} = ctx.request.body
            console.log('Obtencion de los datos...')
            console.log(FK_categorias);

            if(!Name || !Description || !Price || !Stock || !FK_categorias){
                return ctx.badRequest('Error: Todos los campos son solicitados')
            }

            if(Price <= 0 ){
                return ctx.badRequest('Error: El precio del producto no puede ser menor o igual a 0');
            }

            if(Stock <= 0 ){
                return ctx.badRequest('Error: El stock del producto no puede ser menor o igual a 0');
            }

            if(!FK_proveedor){
                return ctx.badRequest('Error: Para registrar un producto el provedor es obligatorio');
            }

            const existeProveedor = await proveedorExistente(ctx, headers, FK_proveedor)

            if(existeProveedor.success === false){
                return ctx.badRequest(existeProveedor.error);
            }

            const categoria = await categoriasExistente(headers, FK_categorias)

            if(categoria.success === false){
                return ctx.badRequest(`Las categorias ${categoria.errores} No existen`);
            }
            console.log('TODO BIEN HASTA AHORA LINEA 94')

            const existeProducto = await productoExistente(ctx, headers, Name, FK_proveedor)
            if(existeProducto === true){
                return ctx.badRequest('Error: El producto ya esta registrado con este proveedor');
            }

            const data = {
                data: {
                    Name, 
                    Description, 
                    Price, 
                    Stock, 
                    'FK_proveedor': existeProveedor.proveedor, 
                    'FK_categorias': categoria.categorias
                }
            }
            console.log(data.data)

            console.log('TODO BIEN HASTA AHORA LINEA 106')

            const newProducto = await axios.post('http://127.0.0.1:1337/api/productos',data, headers);
            console.log('TODO BIEN HASTA AHORA LINEA 109')

            return ctx.send({
                message: 'Producto registrado correctamente',
                producto: newProducto.data
            });

        } catch (error) {
            console.error("Error al registrar el producto:", error);
            return ctx.internalServerError("Ocurrió un error al registrar el producto");
        }
    },

    async productosMultiplesCategorias(ctx){
        try {

            const token = ctx.request.headers.authorization?.split(' ')[1]
            const infoProductos = await axios.get('http://127.0.0.1:1337/api/productos?populate=*',
                {
                    headers:{
                        'Authorization': `bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            )
            const producto = infoProductos.data.data
            console.log(producto)
            const productosCategoria = []

            for(let i = 0; i < producto.length; i++){
                if(producto[i].FK_categorias.length >= 1){
                    productosCategoria.push(producto[i])
                }
            }
            ctx.status = 200;
            ctx.body = {
                message: "Productos con múltiples categorías encontrados",
                data: productosCategoria
            };
        } catch (error) {
            console.error(error)
        }
    }
}));
