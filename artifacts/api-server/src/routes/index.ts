import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storageRouter from "./storage";
import usersRouter from "./users";
import contentRouter from "./content";
import socialRouter from "./social";
import watchRouter from "./watch";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);
router.use(usersRouter);
router.use(contentRouter);
router.use(socialRouter);
router.use(watchRouter);
router.use(adminRouter);

export default router;
