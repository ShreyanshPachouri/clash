import { Router, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { formatError, imageValidator, removeImage, uploadFile } from '../helper.js';
import { clashSchema } from '../validations/clashValidation.js';
import type { UploadedFile } from 'express-fileupload';
import prisma from '../config/database.js';
import authMiddleware from '../middleware/AuthMiddleware.js';

const router = Router();

// Create a clash
router.post("/", authMiddleware, async (req: Request, res: Response) => {
    try{
        const body = req.body;
        const payload = clashSchema.parse(body);

        if(req.files?.image){
            const image = req.files?.image as UploadedFile;
            const validMsg = imageValidator(image.size, image.mimetype);

            if(validMsg){
                return res.status(422).json({ errors: { image: validMsg } })
            }

            payload.image = await uploadFile(image);
        }

        else{
            return res.status(422).json({ errors: { image: "Image is required." } })
        }

        await prisma.clash.create({
            data: {
                title: payload.title,
                description: payload?.description,
                image: payload.image,
                user_id: req.user?.id!,
                expire_at: new Date(payload.expire_at),
            }
        })

        return res.json({ message: "Clash created successfully!" });
    }
    
    catch(error){
        if(error instanceof ZodError){
            const errors = formatError(error)
            return res.status(422).json({ message: "Invalid format", errors})
        }
        
        console.log(error)
        return res.status(500).json({ message: "Something went wrong.", error})
    }
})

// Add the images that will clash against each other
router.post("/items", authMiddleware, async (req: Request, res: Response) => {
    try{
        const { id } = req.body;

        const clash = await prisma.clash.findUnique({
            select: { user_id: true },
            where: { id: Number(id) }
        })

        if(!clash){
            return res.status(404).json({ message: "Clash not found." })
        }

        if(clash.user_id !== req.user?.id){
            return res.status(401).json({ message: "Unauthorized" })
        }

        const files = req.files?.["images[]"];
        const images: UploadedFile[] = Array.isArray(files) ? files : files ? [files] : [];

        if(images.length < 2){
            return res.status(422).json({ message: "Please select at least 2 images for clashing." })
        }

        const imgErrors: string[] = images.map((img) => imageValidator(img.size, img.mimetype) ?? "")

        if(imgErrors.some((msg) => msg !== "")){
            return res.status(422).json({ errors: imgErrors })
        }

        const uploadedImages = await Promise.all(images.map((img) => uploadFile(img)))

        await prisma.clashItem.createMany({
            data: uploadedImages.map((image) => ({
                image,
                clash_id: Number(id)
            }))
        })

        return res.json({ message: "Clash items added successfully!" });
    }

    catch(error){
        console.log(error)
        return res.status(500).json({ message: "Something went wrong.", error})
    }
})

// List clashes of the logged in user
router.get("/", authMiddleware, async(req: Request, res: Response) => {
    try{
        const clash = await prisma.clash.findMany({
            where: {
                user_id: req.user?.id!
            },

            orderBy: {
                id: "desc"
            }
        })

        return res.json({ message: "Clash fetched successfully!", data: clash });
    }

    catch(error){
        return res.status(500).json({ message: "Something went wrong.", error})
    }
})

// Public: anyone with the link can view a clash, its items and comments
router.get("/:id", async(req: Request, res: Response) => {
    try{
        const { id } = req.params;

        const clash = await prisma.clash.findUnique({
            where: {
                id: Number(id)
            },

            include: {
                ClashItem: {
                    select: {
                        id: true,
                        image: true,
                        count: true
                    },

                    orderBy: {
                        id: "asc"
                    }
                },

                ClashComments: {
                    select: {
                        id: true,
                        comment: true,
                        created_at: true
                    },

                    orderBy: {
                        id: "desc"
                    }
                }
            }
        })

        return res.json({ message: "Clash fetched successfully!", data: clash });
    }

    catch(error){
        return res.status(500).json({ message: "Something went wrong.", error})
    }
})

router.put("/:id", authMiddleware, async (req: Request, res: Response) => {
    try{
        const { id } = req.params;
        const body = req.body;
        const payload = clashSchema.parse(body);

        const clash = await prisma.clash.findUnique({
            select: {
                image: true,
                user_id: true
            },

            where: {
                id: Number(id)
            }
        })

        if(!clash){
            return res.status(404).json({ message: "Clash not found." })
        }

        if(clash.user_id !== req.user?.id){
            return res.status(401).json({ message: "Unauthorized" })
        }

        if(req.files?.image){
            const image = req.files?.image as UploadedFile;
            const validMsg = imageValidator(image.size, image.mimetype);

            if(validMsg){
                return res.status(422).json({ errors: { image: validMsg } })
            }

            removeImage(clash.image)
            payload.image = await uploadFile(image);
        }

        await prisma.clash.update({
            where: {
                id: Number(id)
            },

            data: {
                ...payload,
                expire_at: new Date(payload.expire_at)
            }
        })

        return res.json({ message: "Clash updated successfully!" });
    }
    
    catch(error){
        if(error instanceof ZodError){
            const errors = formatError(error)
            return res.status(422).json({ message: "Invalid format", errors})
        }
        
        console.log(error)
        return res.status(500).json({ message: "Something went wrong.", error})
    }
})

router.delete("/:id", authMiddleware, async(req: Request, res: Response) => {
    try{
        const { id } = req.params;

        const clash = await prisma.clash.findUnique({
            select: {
                image: true,
                user_id: true,
                ClashItem: {
                    select: {
                        image: true
                    }
                }
            },
            
            where: {
                id: Number(id)
            }
        })

        if(!clash){
            return res.status(404).json({ message: "Clash not found." })
        }

        if(clash.user_id !== req.user?.id){
            return res.status(401).json({ message: "Unauthorized" })
        }

        removeImage(clash.image)
        clash.ClashItem.forEach((item) => removeImage(item.image))

        // Items and comments are removed by the ON DELETE CASCADE foreign keys
        await prisma.clash.delete({
            where: {
                id: Number(id)
            }
        })

        return res.json({ message: "Clash deleted successfully!" });
    }

    catch(error){
        return res.status(500).json({ message: "Something went wrong.", error})
    }
})

export default router;
