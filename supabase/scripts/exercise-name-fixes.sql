-- Limpieza one-shot de nombres de ejercicios.
-- Generado por scripts/fix-exercise-names.mjs
-- Generado: 2026-06-10T18:51:01.093Z
-- Total cambios: 792
--
-- Pegá este script completo en el SQL Editor de Supabase.
-- Va dentro de una transacción: si algún UPDATE falla, se revierte todo.

BEGIN;

-- Alterno double clubbell front flag press
UPDATE public.exercises SET name = 'Alternado doble clubbell front press bandera' WHERE id = '7b9f1db0-4ed2-480f-9ace-fda1891b9a2d';
-- Alterno double clubbell inside circle
UPDATE public.exercises SET name = 'Alternado doble clubbell círculo interno' WHERE id = '683edf4b-b68d-4be1-97c0-2970798ac435';
-- Alterno double clubbell outside circle
UPDATE public.exercises SET name = 'Alternado doble clubbell círculo externo' WHERE id = '331d4985-355b-4078-b0bb-3b9ab9dd67f4';
-- Alterno double clubbell pullover
UPDATE public.exercises SET name = 'Alternado doble clubbell pullover' WHERE id = '7b02aabc-7a8a-47b4-b633-4678cc3b2fa5';
-- Alterno double clubbell shield cast
UPDATE public.exercises SET name = 'Alternado doble clubbell shield cast' WHERE id = '90252639-ccdb-4ce8-a675-030cf0e4d88a';
-- Alterno double clubbell side flag press
UPDATE public.exercises SET name = 'Alternado doble clubbell side press bandera' WHERE id = 'bcded363-76c2-4118-b657-86fbaa9869f6';
-- Alterno double clubbell torch press
UPDATE public.exercises SET name = 'Alternado doble clubbell press antorcha' WHERE id = '70c9a5c1-1809-440c-85ef-f8ed3436375e';
-- Alterno double indian club inner heart shaped balanceo
UPDATE public.exercises SET name = 'Alternado doble indian club balanceo en corazón interno' WHERE id = '8032bcfa-8518-4abd-bc21-46425c25d290';
-- Alterno double indian club outer heart shaped balanceo
UPDATE public.exercises SET name = 'Alternado doble indian club balanceo en corazón externo' WHERE id = '90f6064d-7a53-450e-8d98-221934eb8bb5';
-- Alterno double kettlebell bicep curl
UPDATE public.exercises SET name = 'Alternado doble kettlebell curl de bíceps' WHERE id = '5a032d82-fdde-440d-a432-5a426f290bce';
-- Alterno double kettlebell bottoms up cyclist thruster
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up ciclista thruster' WHERE id = '7f58b3a2-3f9e-4653-8fda-3a1a552a6b17';
-- Alterno double kettlebell bottoms up decline press banca
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up press banca declinado' WHERE id = '27112756-318a-456d-89f0-0951b690ef6b';
-- Alterno double kettlebell bottoms up empuje jerk
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up push jerk' WHERE id = '329ea34c-a1f2-49bb-ae26-3f1de66f63a6';
-- Alterno double kettlebell bottoms up empuje press
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up push press' WHERE id = 'fcb76eb6-c9ae-4c74-bfac-ba5cc77e5586';
-- Alterno double kettlebell bottoms up floor press
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up press de suelo' WHERE id = 'bd807a88-9a51-4b83-971d-549dded476d2';
-- Alterno double kettlebell bottoms up half kneeling press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up media rodilla en suelo press militar' WHERE id = 'f46ecf00-4129-438e-a832-116788cce8a0';
-- Alterno double kettlebell bottoms up incline press banca
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up press banca inclinado' WHERE id = '4c9f5876-2f05-4f56-be9f-61edb4a460ec';
-- Alterno double kettlebell bottoms up press banca
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up press banca' WHERE id = 'feb4ce6a-55a7-45c2-bc50-77571545f0a3';
-- Alterno double kettlebell bottoms up press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up press militar' WHERE id = '9d09ed5e-735c-46d4-a6fa-753a74d46f8c';
-- Alterno double kettlebell bottoms up seated press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up sentado press militar' WHERE id = '07a2a1a0-8a44-41bd-8d28-c49fc6f760b0';
-- Alterno double kettlebell bottoms up sots press
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up sots press' WHERE id = '0758258c-b8b2-4ea4-8e2b-72a1bdf8ff55';
-- Alterno double kettlebell bottoms up tall kneeling press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up arrodillado press militar' WHERE id = '03114acb-b4ed-477e-8194-ab6603fdca56';
-- Alterno double kettlebell bottoms up thruster
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up thruster' WHERE id = 'f7da1a5b-042a-4c14-8a01-1a143d5907dc';
-- Alterno double kettlebell bottoms up z press
UPDATE public.exercises SET name = 'Alternado doble kettlebell bottoms up z press' WHERE id = 'ba4a109d-0510-4a98-b5dd-016c6eb56579';
-- Alterno double kettlebell cyclist thruster
UPDATE public.exercises SET name = 'Alternado doble kettlebell ciclista thruster' WHERE id = 'c439b90f-da59-490d-922e-8721a591bd36';
-- Alterno double kettlebell decline press banca
UPDATE public.exercises SET name = 'Alternado doble kettlebell press banca declinado' WHERE id = '2861d182-92e2-4686-af08-85b6aa994021';
-- Alterno double kettlebell empuje jerk
UPDATE public.exercises SET name = 'Alternado doble kettlebell push jerk' WHERE id = 'c0f635e0-8035-42a6-abde-0bc9db7bbd54';
-- Alterno double kettlebell empuje press
UPDATE public.exercises SET name = 'Alternado doble kettlebell push press' WHERE id = '4e43fce2-7901-42fe-8f05-403089d2b5b1';
-- Alterno double kettlebell floor press
UPDATE public.exercises SET name = 'Alternado doble kettlebell press de suelo' WHERE id = 'd8f497dd-20b7-4ec9-b0e9-76b4c25f287a';
-- Alterno double kettlebell half kneeling press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell media rodilla en suelo press militar' WHERE id = '12e29821-141c-4877-8852-522dbdfe4992';
-- Alterno double kettlebell incline bench bicep curl
UPDATE public.exercises SET name = 'Alternado doble kettlebell banco inclinado curl de bíceps' WHERE id = '8dc9a0d8-20d3-43e8-84e9-0f0d67473304';
-- Alterno double kettlebell incline bench prone remo
UPDATE public.exercises SET name = 'Alternado doble kettlebell banco inclinado remo en banco prono' WHERE id = '55132e0a-9b9b-4ba6-9756-36ebd76c53f6';
-- Alterno double kettlebell incline press banca
UPDATE public.exercises SET name = 'Alternado doble kettlebell press banca inclinado' WHERE id = '910661e6-952d-4a0c-b561-1081583ca2ea';
-- Alterno double kettlebell press banca
UPDATE public.exercises SET name = 'Alternado doble kettlebell press banca' WHERE id = '8df3c8a5-1c8a-4b39-8496-c878e79ac2d2';
-- Alterno double kettlebell press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell press militar' WHERE id = '01e35c0c-dfe2-4409-bc2a-fb70d7d1ffe6';
-- Alterno double kettlebell prone remo
UPDATE public.exercises SET name = 'Alternado doble kettlebell remo en banco prono' WHERE id = '87a98fc8-aab8-4094-939d-9927292bf6b3';
-- Alterno double kettlebell remo inclinado
UPDATE public.exercises SET name = 'Alternado doble kettlebell remo inclinado' WHERE id = 'c122d5eb-a86c-40df-8aef-999a8b266af6';
-- Alterno double kettlebell rotational press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell press militar rotacional' WHERE id = '2f29da14-3293-42f7-aaf2-9287702fe2f1';
-- Alterno double kettlebell seated bicep curl
UPDATE public.exercises SET name = 'Alternado doble kettlebell sentado curl de bíceps' WHERE id = '90658e34-ddb4-408c-a498-69fea11b17aa';
-- Alterno double kettlebell seated press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell sentado press militar' WHERE id = '04d2813c-e4d7-4ceb-b261-39332e4f1c8e';
-- Alterno double kettlebell sots press
UPDATE public.exercises SET name = 'Alternado doble kettlebell sots press' WHERE id = '66ea36a8-f3e9-457f-b2a3-9baac0acc8c6';
-- Alterno double kettlebell spider curl
UPDATE public.exercises SET name = 'Alternado doble kettlebell curl spider' WHERE id = '12d7f863-0e42-48c0-9397-49f41b15f6d2';
-- Alterno double kettlebell tall kneeling bicep curl
UPDATE public.exercises SET name = 'Alternado doble kettlebell arrodillado curl de bíceps' WHERE id = '200917c7-7c4b-4b97-9d58-ac987ab07d58';
-- Alterno double kettlebell tall kneeling press militar
UPDATE public.exercises SET name = 'Alternado doble kettlebell arrodillado press militar' WHERE id = '7859d8c9-22de-49c5-9d2c-2eb66c33890a';
-- Alterno double kettlebell thruster
UPDATE public.exercises SET name = 'Alternado doble kettlebell thruster' WHERE id = '3cd54829-7eaa-4c13-b52d-b46598abd45a';
-- Alterno double kettlebell z press
UPDATE public.exercises SET name = 'Alternado doble kettlebell z press' WHERE id = '0ee27548-57a4-4467-b58e-53c72a06f4e3';
-- Alterno mancuerna una mano devil press
UPDATE public.exercises SET name = 'Alternado mancuerna una mano devil press' WHERE id = '89dc408e-4f38-49db-9465-4108c86a90c9';
-- Alterno mancuerna una mano hang arranque
UPDATE public.exercises SET name = 'Alternado mancuerna una mano arranque colgante' WHERE id = 'fabf4648-6c1c-4695-b210-95fd768540f6';
-- Alterno mancuerna una mano hang power cargada
UPDATE public.exercises SET name = 'Alternado mancuerna una mano cargada colgante de fuerza' WHERE id = 'a5a5862f-3e88-480c-82b2-3b7c2323b962';
-- Alterno mancuerna una mano low hold alterno lateral zancada
UPDATE public.exercises SET name = 'Alternado mancuerna una mano low hold alternado zancada lateral' WHERE id = '838b82c2-fcfc-42b7-87e1-3d85892b57ad';
-- Alterno mancuerna una mano pendlay remo
UPDATE public.exercises SET name = 'Alternado mancuerna una mano remo Pendlay' WHERE id = 'cd2799a3-9b6a-4347-9561-abb33fe107e3';
-- Alterno mancuerna una mano pies elevados plancha jalón through
UPDATE public.exercises SET name = 'Alternado mancuerna una mano pies elevados plancha jalón through' WHERE id = 'bd4e4250-43e3-41a9-a18e-00e5a6f7c090';
-- Alterno mancuerna una mano plancha jalón through
UPDATE public.exercises SET name = 'Alternado mancuerna una mano plancha jalón through' WHERE id = '180b30db-bbc7-4e2e-927c-5d4b5a4967aa';
-- Alterno mancuerna una mano power arranque
UPDATE public.exercises SET name = 'Alternado mancuerna una mano arranque de fuerza' WHERE id = '6d82878d-a16d-4b96-9502-75efa7bd6d76';
-- Alterno mancuerna una mano sentadilla arranque
UPDATE public.exercises SET name = 'Alternado mancuerna una mano sentadilla arranque' WHERE id = '6f5c3d67-3ff7-4074-a2f2-26174e9fdd3c';
-- Alterno mancuernas arnold press
UPDATE public.exercises SET name = 'Alternado mancuernas press Arnold' WHERE id = '03659fee-6060-49fe-b76e-c6192085d5fd';
-- Alterno mancuernas bicep curl
UPDATE public.exercises SET name = 'Alternado mancuernas curl de bíceps' WHERE id = 'cf4f9584-21d8-423c-8037-ff174c531fe9';
-- Alterno mancuernas cross body hammer curl
UPDATE public.exercises SET name = 'Alternado mancuernas curl martillo cruzado' WHERE id = 'c04d08c6-9744-412f-ba19-4e851106211c';
-- Alterno mancuernas cyclist thruster
UPDATE public.exercises SET name = 'Alternado mancuernas ciclista thruster' WHERE id = 'ffa1b942-6d4a-4477-857d-507fff0fb65e';
-- Alterno mancuernas decline press banca
UPDATE public.exercises SET name = 'Alternado mancuernas press banca declinado' WHERE id = '85fc64d8-7c41-4c6d-8587-864b984ea785';
-- Alterno mancuernas elevación frontal
UPDATE public.exercises SET name = 'Alternado mancuernas elevación frontal' WHERE id = '1480313d-f60b-4051-962a-7dd89993f28f';
-- Alterno mancuernas empuje jerk
UPDATE public.exercises SET name = 'Alternado mancuernas push jerk' WHERE id = '4080bf93-86f5-41eb-958d-cc06de0046dd';
-- Alterno mancuernas empuje press
UPDATE public.exercises SET name = 'Alternado mancuernas push press' WHERE id = '123233aa-a0e3-4871-987e-352a49610289';
-- Alterno mancuernas floor press
UPDATE public.exercises SET name = 'Alternado mancuernas press de suelo' WHERE id = '34ff2548-398c-4438-bf20-f924b25decfe';
-- Alterno mancuernas half kneeling press militar
UPDATE public.exercises SET name = 'Alternado mancuernas media rodilla en suelo press militar' WHERE id = 'f8f2f506-6379-485b-b388-dff5e463b4ad';
-- Alterno mancuernas hammer curl
UPDATE public.exercises SET name = 'Alternado mancuernas curl martillo' WHERE id = '08124db7-c3d5-4d12-8042-ba25ec5d029e';
-- Alterno mancuernas incline bench bicep curl
UPDATE public.exercises SET name = 'Alternado mancuernas banco inclinado curl de bíceps' WHERE id = '7cc32648-faff-4e43-8c3b-51b8b159159f';
-- Alterno mancuernas incline bench hammer curl
UPDATE public.exercises SET name = 'Alternado mancuernas banco inclinado curl martillo' WHERE id = '09b799c5-4307-43d6-928b-292e0969375b';
-- Alterno mancuernas incline bench prone hammer curl
UPDATE public.exercises SET name = 'Alternado mancuernas banco inclinado prone curl martillo' WHERE id = '5489e179-15ec-4dc2-8094-bf1b775d5abd';
-- Alterno mancuernas incline bench prone remo
UPDATE public.exercises SET name = 'Alternado mancuernas banco inclinado remo en banco prono' WHERE id = '90918619-641b-4f12-a8c1-214e25350907';
-- Alterno mancuernas incline bench zottman curl
UPDATE public.exercises SET name = 'Alternado mancuernas banco inclinado curl Zottman' WHERE id = '0861a5d0-801c-46cd-bae6-e8e5832b250c';
-- Alterno mancuernas incline press banca
UPDATE public.exercises SET name = 'Alternado mancuernas press banca inclinado' WHERE id = '226d7739-87a8-4004-b9a4-3070346bba92';
-- Alterno mancuernas press banca
UPDATE public.exercises SET name = 'Alternado mancuernas press banca' WHERE id = '55b36fd3-45c2-467a-8de8-fdcf377d707a';
-- Alterno mancuernas press militar
UPDATE public.exercises SET name = 'Alternado mancuernas press militar' WHERE id = '59f4c719-550f-4649-9add-aafaf4c59e9e';
-- Alterno mancuernas prone remo
UPDATE public.exercises SET name = 'Alternado mancuernas remo en banco prono' WHERE id = '9b2b0bee-c837-40e7-96be-d5cc0d506312';
-- Alterno mancuernas remo inclinado
UPDATE public.exercises SET name = 'Alternado mancuernas remo inclinado' WHERE id = '42782751-bfab-423c-a794-494f4b394760';
-- Alterno mancuernas seated arnold press
UPDATE public.exercises SET name = 'Alternado mancuernas sentado press Arnold' WHERE id = 'a060b54e-c33b-4247-9d59-699d21ad23e4';
-- Alterno mancuernas seated bicep curl
UPDATE public.exercises SET name = 'Alternado mancuernas sentado curl de bíceps' WHERE id = '18635437-8901-4fdb-9629-749c8bb52218';
-- Alterno mancuernas seated hammer curl
UPDATE public.exercises SET name = 'Alternado mancuernas sentado curl martillo' WHERE id = '591cb151-6f33-4b76-a33a-9698559516c0';
-- Alterno mancuernas seated press militar
UPDATE public.exercises SET name = 'Alternado mancuernas sentado press militar' WHERE id = 'a2689f3b-f6e4-4a02-bace-08875e165456';
-- Alterno mancuernas seated zottman curl
UPDATE public.exercises SET name = 'Alternado mancuernas sentado curl Zottman' WHERE id = '5339f43b-0f13-4ec1-9182-00cbd706f9c6';
-- Alterno mancuernas sots press
UPDATE public.exercises SET name = 'Alternado mancuernas sots press' WHERE id = '7f912827-d5df-4003-963a-ba354e912484';
-- Alterno mancuernas spider curl
UPDATE public.exercises SET name = 'Alternado mancuernas curl spider' WHERE id = 'a41d37f1-9ba5-44b6-8477-2442265baff4';
-- Alterno mancuernas tall kneeling arnold press
UPDATE public.exercises SET name = 'Alternado mancuernas arrodillado press Arnold' WHERE id = '8107753d-b0c9-46df-91be-85a5e4d53e1d';
-- Alterno mancuernas tall kneeling press militar
UPDATE public.exercises SET name = 'Alternado mancuernas arrodillado press militar' WHERE id = '1367361b-6c18-4e2c-af73-18ab3d60978e';
-- Alterno mancuernas thruster
UPDATE public.exercises SET name = 'Alternado mancuernas thruster' WHERE id = '02d2de01-792f-40be-a402-fb7b90b39cfe';
-- Alterno mancuernas top down decline press banca
UPDATE public.exercises SET name = 'Alternado mancuernas top down press banca declinado' WHERE id = 'd3fbde9a-fac0-4374-9723-81bf1ac0bc1e';
-- Alterno mancuernas top down incline press banca
UPDATE public.exercises SET name = 'Alternado mancuernas top down press banca inclinado' WHERE id = '690e4c89-35c2-4124-875c-635ef6b1c4fc';
-- Alterno mancuernas top down press banca
UPDATE public.exercises SET name = 'Alternado mancuernas top down press banca' WHERE id = '07f187d1-9316-49b8-b7af-b38455992790';
-- Alterno mancuernas z press
UPDATE public.exercises SET name = 'Alternado mancuernas z press' WHERE id = '2fb41552-93ea-4c52-9ff6-a33cdf09434b';
-- Alterno mancuernas zottman curl
UPDATE public.exercises SET name = 'Alternado mancuernas curl Zottman' WHERE id = 'faf72afc-fb8f-45a0-8b21-3de57e08b8f2';
-- Alterno una mano clubbell inside circle to shield cast
UPDATE public.exercises SET name = 'Alternado una mano clubbell círculo interno a shield cast' WHERE id = 'ab4bcbdc-3a61-4407-bf52-a71d8f8b5273';
-- Alterno una mano clubbell mill
UPDATE public.exercises SET name = 'Alternado una mano clubbell molino' WHERE id = '216e1deb-5a90-4028-8a73-d46b3f7cd129';
-- Alterno una mano clubbell reverse mill
UPDATE public.exercises SET name = 'Alternado una mano clubbell inverso molino' WHERE id = '881c4857-4f49-4eb2-83ac-0a45a33dc85c';
-- Alterno una mano clubbell side to side balanceo
UPDATE public.exercises SET name = 'Alternado una mano clubbell side a balanceo lateral' WHERE id = '7463bfda-47de-42ed-8c2d-daf05223258b';
-- Alterno una mano kettlebell alterno staggered stance balanceo
UPDATE public.exercises SET name = 'Alternado una mano kettlebell alternado staggered stance balanceo' WHERE id = '78d2fc35-3188-4aa2-af49-2925ac1b863e';
-- Alterno una mano kettlebell around the world
UPDATE public.exercises SET name = 'Alternado una mano kettlebell around the world' WHERE id = '395699d1-cc17-4e32-8c1c-ffde179f040f';
-- Alterno una mano kettlebell around the world high catch
UPDATE public.exercises SET name = 'Alternado una mano kettlebell around the world high catch' WHERE id = '352e4b25-b181-46e6-855e-be2aa7980692';
-- Alterno una mano kettlebell around the world high catch to sentadilla
UPDATE public.exercises SET name = 'Alternado una mano kettlebell around the world high catch a sentadilla' WHERE id = '30d5a228-04c7-4e8e-a455-ade4481a9865';
-- Alterno una mano kettlebell arranque
UPDATE public.exercises SET name = 'Alternado una mano kettlebell arranque' WHERE id = '44eeb22e-4b61-45eb-b80a-36c0fd207f6d';
-- Alterno una mano kettlebell arranque to overhead sentadilla
UPDATE public.exercises SET name = 'Alternado una mano kettlebell arranque a sobre la cabeza sentadilla' WHERE id = 'b25f3e1c-ce35-4613-92a9-81fed1888bb6';
-- Alterno una mano kettlebell balanceo
UPDATE public.exercises SET name = 'Alternado una mano kettlebell balanceo' WHERE id = '569bc907-2aee-4506-9f19-09132a121182';
-- Alterno una mano kettlebell ballistic remo
UPDATE public.exercises SET name = 'Alternado una mano kettlebell ballistic remo' WHERE id = '568a7f03-286d-4159-b58e-79f30ffc20c9';
-- Alterno una mano kettlebell bottoms up arranque
UPDATE public.exercises SET name = 'Alternado una mano kettlebell bottoms up arranque' WHERE id = '84bae352-efba-4f3f-be71-1b2417244ce8';
-- Alterno una mano kettlebell bottoms up cargada
UPDATE public.exercises SET name = 'Alternado una mano kettlebell bottoms up cargada' WHERE id = 'b4f7a9e3-7a4d-48e8-995a-2231df76af5d';
-- Alterno una mano kettlebell bottoms up cargada to front rack sentadilla
UPDATE public.exercises SET name = 'Alternado una mano kettlebell bottoms up cargada a rack frontal sentadilla' WHERE id = 'b99675c7-94d1-4a7a-98d3-2e69179e76a4';
-- Alterno una mano kettlebell bottoms up cargada to press militar
UPDATE public.exercises SET name = 'Alternado una mano kettlebell bottoms up cargada a press militar' WHERE id = 'de70dc6b-29bc-4f75-8039-379c837946cd';
-- Alterno una mano kettlebell bottoms up cargada to split jerk
UPDATE public.exercises SET name = 'Alternado una mano kettlebell bottoms up cargada a split jerk' WHERE id = '3dc45a1e-d849-468a-8477-a39b5bea6f15';
-- Alterno una mano kettlebell bottoms up cargada to thruster
UPDATE public.exercises SET name = 'Alternado una mano kettlebell bottoms up cargada a thruster' WHERE id = 'ead5a515-c65b-4e48-b7f7-20e237c40ec0';
-- Alterno una mano kettlebell bottoms up dead cargada
UPDATE public.exercises SET name = 'Alternado una mano kettlebell bottoms up dead cargada' WHERE id = '0a45c641-85a8-4fb1-854c-8cf74dcfe801';
-- Alterno una mano kettlebell cargada
UPDATE public.exercises SET name = 'Alternado una mano kettlebell cargada' WHERE id = '3198244f-f911-427f-a6d3-baae3bbd539a';
-- Alterno una mano kettlebell cargada to bent press
UPDATE public.exercises SET name = 'Alternado una mano kettlebell cargada a bent press' WHERE id = '7e125671-764e-40d3-9d33-66cb82789f1f';
-- Alterno una mano kettlebell cargada to empuje jerk
UPDATE public.exercises SET name = 'Alternado una mano kettlebell cargada a push jerk' WHERE id = '5864b923-5809-4b7a-98f0-49eba2717edf';
-- Alterno una mano kettlebell cargada to empuje press
UPDATE public.exercises SET name = 'Alternado una mano kettlebell cargada a push press' WHERE id = 'febd6966-b39c-4052-8ec9-c0a0ee8eae9f';
-- Alterno una mano kettlebell cargada to front rack sentadilla
UPDATE public.exercises SET name = 'Alternado una mano kettlebell cargada a rack frontal sentadilla' WHERE id = 'a79e9401-7077-48da-8b0c-c40d7a4da95f';
-- Alterno una mano kettlebell cargada to press militar
UPDATE public.exercises SET name = 'Alternado una mano kettlebell cargada a press militar' WHERE id = '784e0319-f700-4c7c-831b-ebdb083f75d9';
-- Alterno una mano kettlebell cargada to split jerk
UPDATE public.exercises SET name = 'Alternado una mano kettlebell cargada a split jerk' WHERE id = '02c9ed5e-9e39-4a35-a1f3-b020e4bc5e89';
-- Alterno una mano kettlebell cargada to thruster
UPDATE public.exercises SET name = 'Alternado una mano kettlebell cargada a thruster' WHERE id = '57077ffe-76b1-4101-9b25-48781a7cc91d';
-- Alterno una mano kettlebell dead arranque
UPDATE public.exercises SET name = 'Alternado una mano kettlebell dead arranque' WHERE id = '1eb1df2f-91a0-4e47-a47d-392ad2ff5f86';
-- Alterno una mano kettlebell dead cargada
UPDATE public.exercises SET name = 'Alternado una mano kettlebell dead cargada' WHERE id = '735631f3-2463-49f8-b7bf-ea97f872cffe';
-- Alterno una mano kettlebell dead cargada to empuje jerk
UPDATE public.exercises SET name = 'Alternado una mano kettlebell dead cargada a push jerk' WHERE id = 'db86eaf4-899b-4854-8756-ba3778a5391b';
-- Alterno una mano kettlebell dead cargada to empuje press
UPDATE public.exercises SET name = 'Alternado una mano kettlebell dead cargada a push press' WHERE id = 'e2239d8c-8f45-40e1-8598-b3b22c2b094d';
-- Alterno una mano kettlebell dead cargada to front rack sentadilla
UPDATE public.exercises SET name = 'Alternado una mano kettlebell dead cargada a rack frontal sentadilla' WHERE id = '9a959889-5743-4b8f-9fbf-47920b648214';
-- Alterno una mano kettlebell dead cargada to press militar
UPDATE public.exercises SET name = 'Alternado una mano kettlebell dead cargada a press militar' WHERE id = '8976b3c4-8afb-4e71-87dd-4f9f728fae43';
-- Alterno una mano kettlebell dead cargada to thruster
UPDATE public.exercises SET name = 'Alternado una mano kettlebell dead cargada a thruster' WHERE id = '2b9386fb-4474-4a55-94ca-bcf50526de12';
-- Alterno una mano kettlebell dead half arranque
UPDATE public.exercises SET name = 'Alternado una mano kettlebell dead half arranque' WHERE id = 'e4d762b1-4a5f-4058-a991-ab046cc69c45';
-- Alterno una mano kettlebell half arranque
UPDATE public.exercises SET name = 'Alternado una mano kettlebell half arranque' WHERE id = '5c382101-9773-4cb4-a676-f33e7ecca451';
-- Alterno una mano kettlebell half kneeling around the world high catch
UPDATE public.exercises SET name = 'Alternado una mano kettlebell media rodilla en suelo around the world high catch' WHERE id = '022e1dab-c344-4836-b895-203005e6e9f0';
-- Alterno una mano kettlebell knee flotación quadruped jalón through
UPDATE public.exercises SET name = 'Alternado una mano kettlebell knee flotación quadruped jalón through' WHERE id = 'dd44c801-b477-43a2-a506-439a710fa161';
-- Alterno una mano kettlebell low hold alterno lateral zancada
UPDATE public.exercises SET name = 'Alternado una mano kettlebell low hold alternado zancada lateral' WHERE id = '7b3cb12e-4191-4af7-9080-0b30ec6e829e';
-- Alterno una mano kettlebell outside balanceo
UPDATE public.exercises SET name = 'Alternado una mano kettlebell outside balanceo' WHERE id = '0b800c15-64b3-4f6d-b0f4-a4e306f03bd7';
-- Alterno una mano kettlebell pendlay remo
UPDATE public.exercises SET name = 'Alternado una mano kettlebell remo Pendlay' WHERE id = '5f47cb75-be24-4b9e-8fd9-728f5dcc209b';
-- Alterno una mano kettlebell pies elevados plancha jalón through
UPDATE public.exercises SET name = 'Alternado una mano kettlebell pies elevados plancha jalón through' WHERE id = 'fc1ade85-75b4-432f-b1ea-929d95fedeee';
-- Alterno una mano kettlebell plancha jalón through
UPDATE public.exercises SET name = 'Alternado una mano kettlebell plancha jalón through' WHERE id = 'a01934ec-dbca-4f00-bfe0-62e5f34cad84';
-- Alterno una mano kettlebell start stop arranque
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop arranque' WHERE id = '43c85759-6ed7-4242-a0ab-34bd6d6eb601';
-- Alterno una mano kettlebell start stop balanceo
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop balanceo' WHERE id = 'a2f22216-a202-4055-8987-980dfab3df85';
-- Alterno una mano kettlebell start stop cargada
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop cargada' WHERE id = '7fab2663-87f1-4e20-b7e3-5e04937c3e2c';
-- Alterno una mano kettlebell start stop cargada to empuje jerk
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop cargada a push jerk' WHERE id = '04e123a1-1ca6-4ebe-bf1c-ac536e2b7e0d';
-- Alterno una mano kettlebell start stop cargada to empuje press
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop cargada a push press' WHERE id = '69b0dda5-a7ce-4190-8dc1-996f1478f9d1';
-- Alterno una mano kettlebell start stop cargada to front rack sentadilla
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop cargada a rack frontal sentadilla' WHERE id = '29c61769-5f9c-4bfb-a76f-6951e19cbed1';
-- Alterno una mano kettlebell start stop cargada to press militar
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop cargada a press militar' WHERE id = 'bb3004a7-d0df-428e-ac09-340dbe0f4dd8';
-- Alterno una mano kettlebell start stop cargada to split jerk
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop cargada a split jerk' WHERE id = '48d4bd9a-af43-4cb8-9429-78fbe4d62701';
-- Alterno una mano kettlebell start stop cargada to thruster
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop cargada a thruster' WHERE id = '722a0de8-15e7-47c9-86b5-bb55bf51eba3';
-- Alterno una mano kettlebell start stop half arranque
UPDATE public.exercises SET name = 'Alternado una mano kettlebell start stop half arranque' WHERE id = '7c0f5a22-de1e-45a3-8ce8-12ffe74b8e6d';
-- Alterno una mano kettlebell sumo peso muerto
UPDATE public.exercises SET name = 'Alternado una mano kettlebell sumo peso muerto' WHERE id = '63ee667c-b29c-40c6-8d13-d95fae43c005';
-- Alterno una mano kettlebell tall kneeling around the world high catch
UPDATE public.exercises SET name = 'Alternado una mano kettlebell arrodillado around the world high catch' WHERE id = '8a318a88-c12c-4beb-8551-32a568b6c9e5';
-- Alterno una mano kettlebell thruster
UPDATE public.exercises SET name = 'Alternado una mano kettlebell thruster' WHERE id = 'a42b1950-996b-4c2a-92b6-6c8c0bde8ccf';
-- Alterno una mano kettlebell waiter arranque
UPDATE public.exercises SET name = 'Alternado una mano kettlebell waiter arranque' WHERE id = 'bd1ed1a7-9a76-464b-8392-a5284b8958ae';
-- Alterno una mano kettlebell waiter cargada
UPDATE public.exercises SET name = 'Alternado una mano kettlebell waiter cargada' WHERE id = 'bac81ea5-77e9-4f49-9491-a4b444216b23';
-- Alterno una mano landmine cyclist thruster
UPDATE public.exercises SET name = 'Alternado una mano landmine ciclista thruster' WHERE id = 'ef5f8573-3a4e-4c74-9867-40d616799089';
-- Alterno una mano landmine press de hombros
UPDATE public.exercises SET name = 'Alternado una mano landmine press de hombros' WHERE id = 'ec7a71eb-fef3-40c7-a18e-68e2b6dfdcd6';
-- Alterno una mano landmine tall kneeling press de hombros
UPDATE public.exercises SET name = 'Alternado una mano landmine arrodillado press de hombros' WHERE id = 'cbc67121-f188-44fd-8159-1e333ae91693';
-- Alterno una mano landmine thruster
UPDATE public.exercises SET name = 'Alternado una mano landmine thruster' WHERE id = '3bdf35bb-55bb-450a-ba29-68697ebd18bb';
-- Alterno una mano landmine una pierna standing bent knee press de hombros
UPDATE public.exercises SET name = 'Alternado una mano landmine una pierna de pie rodilla flexionada press de hombros' WHERE id = '0c292e03-f8ab-46c9-886f-7e27e2b5a679';
-- Alterno una mano landmine z press
UPDATE public.exercises SET name = 'Alternado una mano landmine z press' WHERE id = '78a83d0c-5fbe-4e66-b9d2-1bdf27a773fa';
-- Alterno una mano macebell 10 to 2
UPDATE public.exercises SET name = 'Alternado una mano macebell 10 a 2' WHERE id = '3f10e3f8-c64e-4f3e-a125-99dce4f8b3fe';
-- Alterno una mano macebell 360
UPDATE public.exercises SET name = 'Alternado una mano macebell 360' WHERE id = '0869d981-183d-4acd-910b-ea02ecfbf66f';
-- Alterno una mano macebell 360 to ballistic curl
UPDATE public.exercises SET name = 'Alternado una mano macebell 360 a curl balístico' WHERE id = '993c63ea-8355-40ac-9c93-039a4319c7ca';
-- Alterno una mano macebell mill
UPDATE public.exercises SET name = 'Alternado una mano macebell molino' WHERE id = '49ba2152-f495-46a5-aeea-1b8815eee087';
-- Alterno una mano macebell reverse mill
UPDATE public.exercises SET name = 'Alternado una mano macebell inverso molino' WHERE id = '2c87a56e-6281-43c1-b0a6-18becd1c796a';
-- Alterno una mano paralelas flexión
UPDATE public.exercises SET name = 'Alternado una mano paralelas flexión' WHERE id = 'fe9a0b6c-732e-4d8c-bc4e-35323d916c7c';
-- Alterno una mano tall kneeling around the world
UPDATE public.exercises SET name = 'Alternado una mano arrodillado around the world' WHERE id = '3cd29579-6b8d-4832-a610-3b50ee898c0f';
-- Anillas advanced tuck back lever
UPDATE public.exercises SET name = 'Anillas back lever agrupado avanzado' WHERE id = 'b4dc7c7a-5f53-4226-a113-a700ddd3af89';
-- Anillas advanced tuck front lever
UPDATE public.exercises SET name = 'Anillas front lever agrupado avanzado' WHERE id = 'b836aa0f-a648-407f-a426-14194aaf5f79';
-- Anillas advanced tuck front lever dominada
UPDATE public.exercises SET name = 'Anillas front lever agrupado avanzado dominada' WHERE id = 'af48571c-7a40-4276-bdc8-a657ce7d1788';
-- Anillas alterno reach flexión
UPDATE public.exercises SET name = 'Anillas alternado flexión con extensión de brazo' WHERE id = '743e15e1-e4c4-4001-b79b-680b1def5b00';
-- Anillas archer dominada
UPDATE public.exercises SET name = 'Anillas arquero dominada' WHERE id = '017e8e42-2a81-4ca4-ae02-2a747dede73c';
-- Anillas archer flexión
UPDATE public.exercises SET name = 'Anillas arquero flexión' WHERE id = 'f998472a-d059-4267-866b-ad56c1b08dea';
-- Anillas archer remo
UPDATE public.exercises SET name = 'Anillas arquero remo' WHERE id = '26aa56e7-1693-4a71-bd07-f6be2316f343';
-- Anillas back lever pullout
UPDATE public.exercises SET name = 'Anillas back lever salida' WHERE id = '53831356-25f8-41ec-b8aa-f3251800426e';
-- Anillas bent arm bent body press parada de manos
UPDATE public.exercises SET name = 'Anillas brazo y tronco flexionados press parada de manos' WHERE id = '34aada3f-f2bc-4dbc-b542-4b9ee06c58f6';
-- Anillas bent knee limpiaparabrisas
UPDATE public.exercises SET name = 'Anillas rodilla flexionada limpiaparabrisas' WHERE id = '90e539d1-2402-463c-9190-bdd50b797dbf';
-- Anillas body saw
UPDATE public.exercises SET name = 'Anillas sierra del cuerpo' WHERE id = '7e8e3630-32df-450b-83bf-f17be1573fb6';
-- Anillas bulgarian dominada
UPDATE public.exercises SET name = 'Anillas dominada búlgara' WHERE id = '3fb418ac-cb28-4c32-9e6e-2fa1e93360f3';
-- Anillas bulgarian l sit dominada
UPDATE public.exercises SET name = 'Anillas dominada búlgara con L-sit' WHERE id = 'f7d30949-87ee-4824-ab30-cc9128f400c6';
-- Anillas bulgarian remo
UPDATE public.exercises SET name = 'Anillas remo búlgaro' WHERE id = 'a645fc26-db0a-40d5-862c-26473858537d';
-- Anillas chest apertura
UPDATE public.exercises SET name = 'Anillas apertura de pecho' WHERE id = '03ab6734-5185-4d2a-9472-954ce488a9e0';
-- Anillas dead hang
UPDATE public.exercises SET name = 'Anillas colgado muerto' WHERE id = '31776820-3a5b-4f5c-85d5-c253f4a1c51d';
-- Anillas dead hang to front lever dominada
UPDATE public.exercises SET name = 'Anillas colgado muerto a front lever dominada' WHERE id = '5de16824-b8f2-4abc-8c96-60d29b9151c5';
-- Anillas eccentric dominada
UPDATE public.exercises SET name = 'Anillas excéntrico dominada' WHERE id = '12603f96-12cd-4137-a426-725d7ea3d19d';
-- Anillas eccentric dominada supina
UPDATE public.exercises SET name = 'Anillas excéntrico dominada supina' WHERE id = '0d10aadd-9e22-4230-aa85-7f6c5ee8b33b';
-- Anillas false grip dominada
UPDATE public.exercises SET name = 'Anillas agarre falso dominada' WHERE id = '6980e564-321a-47c1-8eef-10fc3217a532';
-- Anillas fondos straight body press to parada de manos
UPDATE public.exercises SET name = 'Anillas fondos straight body press a parada de manos' WHERE id = 'c6d4d0e9-9b13-4a05-a5aa-60b5c7e633ad';
-- Anillas fondos to parada de manos
UPDATE public.exercises SET name = 'Anillas fondos a parada de manos' WHERE id = '264b1be0-85d5-4ee5-8b6f-46155d0e4525';
-- Anillas freestanding parada de manos flexión
UPDATE public.exercises SET name = 'Anillas libre parada de manos flexión' WHERE id = '95015d73-03de-4438-96e8-558ffdc1f162';
-- Anillas front lever jalón to inverted hang
UPDATE public.exercises SET name = 'Anillas front lever jalón a colgado invertido' WHERE id = 'be681538-3d7a-4c0b-ad12-1c1a8cac9239';
-- Anillas german hang pullout
UPDATE public.exercises SET name = 'Anillas colgado alemán salida' WHERE id = '73af4919-109a-43ad-8650-da863e8020b7';
-- Anillas gironda sternum dominada supina
UPDATE public.exercises SET name = 'Anillas dominada supina Gironda al esternón' WHERE id = 'da5a74ea-1390-4c48-a35c-60314b126a71';
-- Anillas grip straddle planche
UPDATE public.exercises SET name = 'Anillas grip abierto planche' WHERE id = 'ec242398-983d-414c-bf17-ad64de13bca5';
-- Anillas grip straddle planche flexión
UPDATE public.exercises SET name = 'Anillas grip abierto planche flexión' WHERE id = '4f71c82e-a616-44e7-b59b-0361f3a22ee1';
-- Anillas half lay back lever
UPDATE public.exercises SET name = 'Anillas medio acostado back lever' WHERE id = 'd8c6d946-d2dc-456e-a74f-e601b0f56769';
-- Anillas half lay front lever
UPDATE public.exercises SET name = 'Anillas medio acostado front lever' WHERE id = 'bd00eaf5-41b8-49e6-93c6-de67c35b217b';
-- Anillas hanging knees to elbows
UPDATE public.exercises SET name = 'Anillas rodillas a codos colgado' WHERE id = 'f815a6d9-31d1-47de-b2fd-99c3915e43f4';
-- Anillas hanging knees to wrists
UPDATE public.exercises SET name = 'Anillas rodillas a muñecas colgado' WHERE id = 'e054fc80-26c6-4c27-b967-54fa2c6a1d7c';
-- Anillas hanging l sit flutter kicks
UPDATE public.exercises SET name = 'Anillas L-sit colgado con patadas flutter' WHERE id = 'ce92fad4-e889-4740-9670-c99ab20c889f';
-- Anillas hanging oblique elevación de rodillas
UPDATE public.exercises SET name = 'Anillas hanging oblicuo elevación de rodillas' WHERE id = 'f4cbf99d-52fb-4d43-bf45-a4d51c059bde';
-- Anillas hanging tuck l sit
UPDATE public.exercises SET name = 'Anillas hanging agrupado l sit' WHERE id = '0a197f62-761b-4add-a519-8120cb30d852';
-- Anillas inverted hang
UPDATE public.exercises SET name = 'Anillas colgado invertido' WHERE id = '358c1ed3-736a-47a6-86ba-cdcb1bf70cf4';
-- Anillas kneeling roll-out
UPDATE public.exercises SET name = 'Anillas arrodillado roll-out' WHERE id = 'cb1623d9-1a7a-486b-ad86-d75bf621dc4c';
-- Anillas l sit archer dominada
UPDATE public.exercises SET name = 'Anillas l sit arquero dominada' WHERE id = 'de83d86f-3fe5-4110-9f5c-a7fc34fa268d';
-- Anillas l sit to tuck planche flexión
UPDATE public.exercises SET name = 'Anillas l sit a agrupado planche flexión' WHERE id = 'be0b0e9d-4e48-4805-ae0c-f5d116d49e5a';
-- Anillas parada de manos lower to back lever
UPDATE public.exercises SET name = 'Anillas parada de manos lower a back lever' WHERE id = 'd14ce512-b79a-4731-b334-20e183f9b485';
-- Anillas parada de manos to elbow lever to parada de manos
UPDATE public.exercises SET name = 'Anillas parada de manos a elbow lever a parada de manos' WHERE id = '2e49715c-b110-41a6-afa5-01ddfbea6fed';
-- Anillas pies elevados archer remo
UPDATE public.exercises SET name = 'Anillas pies elevados arquero remo' WHERE id = 'a9f33394-dc94-49d3-bdf0-bdeca3e18cb5';
-- Anillas pies elevados bulgarian remo
UPDATE public.exercises SET name = 'Anillas pies elevados remo búlgaro' WHERE id = 'f35be051-bcea-4c5d-bba9-bd6f3d3feb4f';
-- Anillas scapular dominada
UPDATE public.exercises SET name = 'Anillas escapular dominada' WHERE id = '1fe82e92-21d5-4a2f-a3de-6892d27e3b5c';
-- Anillas standing roll-out
UPDATE public.exercises SET name = 'Anillas de pie roll-out' WHERE id = 'fd21c76c-90d3-4765-aa7d-0ba612b543fb';
-- Anillas straddle back lever
UPDATE public.exercises SET name = 'Anillas abierto back lever' WHERE id = '5b970987-7a68-4dc3-8365-ce6c7e471f41';
-- Anillas straddle front lever
UPDATE public.exercises SET name = 'Anillas abierto front lever' WHERE id = '406611f5-8479-43ac-9e8d-9f73c311e1b7';
-- Anillas straddle front lever dominada
UPDATE public.exercises SET name = 'Anillas abierto front lever dominada' WHERE id = 'bc2c68e1-0337-4c40-af68-a833f277eacb';
-- Anillas straddle l sit
UPDATE public.exercises SET name = 'Anillas abierto l sit' WHERE id = '7d8bc10f-c92e-4b9e-9ce3-963c33500038';
-- Anillas straddle planche
UPDATE public.exercises SET name = 'Anillas abierto planche' WHERE id = 'f494ac5e-b909-4699-a75b-06b0ce8fefd6';
-- Anillas straddle planche flexión
UPDATE public.exercises SET name = 'Anillas abierto planche flexión' WHERE id = '76dcb836-5929-4c66-a7e8-416392f14160';
-- Anillas straight arm l sit straddle press parada de manos
UPDATE public.exercises SET name = 'Anillas straight arm l sit abierto press parada de manos' WHERE id = '1ad4f4e3-a7b9-45fe-8d34-d57bcb6b0e02';
-- Anillas strict muscle up
UPDATE public.exercises SET name = 'Anillas estricto muscle up' WHERE id = '3c7db879-a6dc-4038-8011-b067718e91ff';
-- Anillas tuck back lever
UPDATE public.exercises SET name = 'Anillas agrupado back lever' WHERE id = '6ec0e76b-65cc-4616-a95b-8c941f447a8e';
-- Anillas tuck back lever with alterno una pierna extensions
UPDATE public.exercises SET name = 'Anillas agrupado back lever con alternado una pierna extensions' WHERE id = 'aa97d93b-d76c-427e-be9b-8d14f1f471d8';
-- Anillas tuck front lever
UPDATE public.exercises SET name = 'Anillas agrupado front lever' WHERE id = 'bde80589-4939-4403-9e59-cfc76b321a86';
-- Anillas tuck front lever dominada
UPDATE public.exercises SET name = 'Anillas agrupado front lever dominada' WHERE id = '4cb440e1-5015-425d-afc5-802b8b772da2';
-- Anillas tuck front lever with alterno una pierna extensions
UPDATE public.exercises SET name = 'Anillas agrupado front lever con alternado una pierna extensions' WHERE id = '19de7a37-e9b2-418a-bb60-207bab05c5f5';
-- Anillas tuck l sit
UPDATE public.exercises SET name = 'Anillas agrupado l sit' WHERE id = '9ed607b5-3875-4fe7-a0a0-d6140ecbd529';
-- Anillas tuck planche
UPDATE public.exercises SET name = 'Anillas agrupado planche' WHERE id = 'bec14065-c1cb-49a0-9d0b-4c4b80b9cc8c';
-- Anillas tuck planche flexión
UPDATE public.exercises SET name = 'Anillas agrupado planche flexión' WHERE id = 'edb38521-e68f-4eb3-be78-f624b3e29ec6';
-- Balón de golpeo alterno rotational overhead slam
UPDATE public.exercises SET name = 'Balón de golpeo alternado rotacional sobre la cabeza slam' WHERE id = 'b16353ec-597b-44eb-8b0f-9cddfedeb8aa';
-- Balón de golpeo half kneeling low to high corte
UPDATE public.exercises SET name = 'Balón de golpeo media rodilla en suelo low a high corte' WHERE id = '136cedc2-7a99-4db8-a26d-14cf8d0ac0bb';
-- Balón de golpeo isometric sentadilla búlgara low to high corte
UPDATE public.exercises SET name = 'Balón de golpeo isometric sentadilla búlgara low a high corte' WHERE id = '62668400-f8f7-4cfc-8d5e-9cee36978be2';
-- Balón de golpeo overhead slam
UPDATE public.exercises SET name = 'Balón de golpeo sobre la cabeza slam' WHERE id = '3e32dba6-61ea-42e0-a1fe-c4e3ee4672d6';
-- Balón de golpeo sentadilla jump overhead slam
UPDATE public.exercises SET name = 'Balón de golpeo sentadilla salto sobre la cabeza slam' WHERE id = '174157a2-8a2f-4b7e-b59a-cd6f532e2c46';
-- Balón de golpeo tall kneeling alterno rotational overhead slam
UPDATE public.exercises SET name = 'Balón de golpeo arrodillado alternado rotacional sobre la cabeza slam' WHERE id = '09335355-a7d8-4a48-8700-b16d0b49e7d7';
-- Balón de golpeo tall kneeling overhead slam
UPDATE public.exercises SET name = 'Balón de golpeo arrodillado sobre la cabeza slam' WHERE id = '966aa381-d5ed-4f79-9e4f-2d7b81d1114b';
-- Balón medicinal alterno una pierna v up
UPDATE public.exercises SET name = 'Balón medicinal alternado una pierna v up' WHERE id = '23a6a42e-c248-4654-82f3-c3a26085aef4';
-- Balón medicinal alterno una pierna v up pase through
UPDATE public.exercises SET name = 'Balón medicinal alternado una pierna v up pase through' WHERE id = 'b30e98e0-6273-4aec-b691-c5d6b884e5b6';
-- Balón medicinal half kneeling low to high corte
UPDATE public.exercises SET name = 'Balón medicinal media rodilla en suelo low a high corte' WHERE id = '907a3c8e-3574-44e2-b5df-9172f37a2ba4';
-- Balón medicinal isometric sentadilla búlgara low to high corte
UPDATE public.exercises SET name = 'Balón medicinal isometric sentadilla búlgara low a high corte' WHERE id = 'ac191a53-a480-45d2-bd43-3244224367a0';
-- Bar advanced tuck back lever
UPDATE public.exercises SET name = 'Bar back lever agrupado avanzado' WHERE id = '05ac2f5b-8c0b-4155-9316-018f65113dd5';
-- Bar advanced tuck front lever
UPDATE public.exercises SET name = 'Bar front lever agrupado avanzado' WHERE id = '3bcc057c-4897-4965-9688-18f1a5c7802e';
-- Bar advanced tuck front lever dominada
UPDATE public.exercises SET name = 'Bar front lever agrupado avanzado dominada' WHERE id = 'f24e1c4e-4a1f-472f-a266-58928995176c';
-- Bar archer dominada
UPDATE public.exercises SET name = 'Bar arquero dominada' WHERE id = '3189609a-e5c8-47b9-8f25-02beb2cf0d45';
-- Bar bent knee limpiaparabrisas
UPDATE public.exercises SET name = 'Bar rodilla flexionada limpiaparabrisas' WHERE id = '4fa466ba-c9b2-4f43-9253-373c13d13013';
-- Bar commando dominada
UPDATE public.exercises SET name = 'Bar comando dominada' WHERE id = '42af5539-7e9c-4576-906e-d800b30638f8';
-- Bar dead hang
UPDATE public.exercises SET name = 'Bar colgado muerto' WHERE id = '05ef0652-8703-43d2-8e7d-7e09ba97130a';
-- Bar dead hang to front lever dominada
UPDATE public.exercises SET name = 'Bar colgado muerto a front lever dominada' WHERE id = '6de17522-f97c-4318-8cd7-ee5821dcdee9';
-- Bar eccentric dominada
UPDATE public.exercises SET name = 'Bar excéntrico dominada' WHERE id = 'c17fb253-0faf-4688-97d4-b1c716c28b46';
-- Bar eccentric dominada supina
UPDATE public.exercises SET name = 'Bar excéntrico dominada supina' WHERE id = '4150cf69-fabc-4273-acd5-302220c426a0';
-- Bar false grip dominada
UPDATE public.exercises SET name = 'Bar agarre falso dominada' WHERE id = 'fd5bd865-679c-43a9-b270-da0473445d2b';
-- Bar front lever jalón to inverted hang
UPDATE public.exercises SET name = 'Bar front lever jalón a colgado invertido' WHERE id = '5994b474-40d8-439d-913b-a9c4345a930a';
-- Bar gironda sternum dominada supina
UPDATE public.exercises SET name = 'Bar dominada supina Gironda al esternón' WHERE id = '2639a9d6-4912-474a-ae91-9c6651b1d1db';
-- Bar half lay back lever
UPDATE public.exercises SET name = 'Bar medio acostado back lever' WHERE id = 'a69758df-b84b-4b1c-919c-486fba6c2091';
-- Bar half lay front lever
UPDATE public.exercises SET name = 'Bar medio acostado front lever' WHERE id = '67096da4-f08d-46e1-86ee-53548bba882e';
-- Bar hanging knees to elbows
UPDATE public.exercises SET name = 'Bar rodillas a codos colgado' WHERE id = '0ec2af48-a352-4f9e-9bb4-17e6bbd353e7';
-- Bar hanging knees to wrists
UPDATE public.exercises SET name = 'Bar rodillas a muñecas colgado' WHERE id = '2510aa98-2d09-4d8c-969d-8e851fc5be5b';
-- Bar hanging l sit flutter kicks
UPDATE public.exercises SET name = 'Bar L-sit colgado con patadas flutter' WHERE id = '2346da69-17a0-40d3-9236-a90c6c7c1ea8';
-- Bar hanging oblique elevación de rodillas
UPDATE public.exercises SET name = 'Bar hanging oblicuo elevación de rodillas' WHERE id = '58885a62-8da2-4f01-99b7-50292ae86ef7';
-- Bar hanging tuck l sit
UPDATE public.exercises SET name = 'Bar hanging agrupado l sit' WHERE id = '29dd470b-f678-45a3-a715-1d91d5bb43b9';
-- Bar inverted hang
UPDATE public.exercises SET name = 'Bar colgado invertido' WHERE id = '6d0ba729-bcad-42ab-95ae-756929879a72';
-- Bar inverted hanging crunch
UPDATE public.exercises SET name = 'Bar crunch colgando invertido' WHERE id = '39c3588b-aa14-4876-b8d0-72d808d696eb';
-- Bar l sit archer dominada
UPDATE public.exercises SET name = 'Bar l sit arquero dominada' WHERE id = '1a01709d-5037-450a-82d8-f505234b5cc2';
-- Bar scapular dominada
UPDATE public.exercises SET name = 'Bar escapular dominada' WHERE id = '9af096b2-61de-4103-bbfe-365e30457c34';
-- Bar straddle back lever
UPDATE public.exercises SET name = 'Bar abierto back lever' WHERE id = '29eb62c6-3b27-494a-9879-3bfa92159e6f';
-- Bar straddle front lever
UPDATE public.exercises SET name = 'Bar abierto front lever' WHERE id = 'e3c3a65e-61b4-4078-ab0b-09da7c906f9d';
-- Bar straddle front lever dominada
UPDATE public.exercises SET name = 'Bar abierto front lever dominada' WHERE id = '2135e5d8-0641-49a2-b73a-8984110a6c24';
-- Bar strict muscle up
UPDATE public.exercises SET name = 'Bar estricto muscle up' WHERE id = '1a798f51-42fa-475e-aad0-9c35700901c8';
-- Bar tuck back lever
UPDATE public.exercises SET name = 'Bar agrupado back lever' WHERE id = '903b668b-93f4-4af6-8a5d-3db6cb03ed98';
-- Bar tuck back lever with alterno una pierna extensions
UPDATE public.exercises SET name = 'Bar agrupado back lever con alternado una pierna extensions' WHERE id = '69afe98f-8129-42dc-b7d5-847c75aa7161';
-- Bar tuck front lever
UPDATE public.exercises SET name = 'Bar agrupado front lever' WHERE id = '47b70977-ed04-47fa-bf83-d51ee5b3ba5c';
-- Bar tuck front lever dominada
UPDATE public.exercises SET name = 'Bar agrupado front lever dominada' WHERE id = '23d74de5-4ad2-49c7-98d4-67e6d60078d8';
-- Bar tuck front lever with alterno una pierna extensions
UPDATE public.exercises SET name = 'Bar agrupado front lever con alternado una pierna extensions' WHERE id = '23506b4e-e06e-448e-8afb-25d61814ad83';
-- Barra arranque balance
UPDATE public.exercises SET name = 'Barra arranque con balance' WHERE id = '9fd3599d-67f7-455b-9877-10a07d418c6b';
-- Barra arranque grip peso muerto
UPDATE public.exercises SET name = 'Barra agarre de arranque peso muerto' WHERE id = 'd832d4f4-c9dd-436f-9e73-899b82f791af';
-- Barra back rack alterno cossack sentadilla
UPDATE public.exercises SET name = 'Barra rack trasero alternado sentadilla cosaca' WHERE id = '7d3d6432-5f69-47d5-b499-56dff6668ecc';
-- Barra back rack alterno curtsy zancada
UPDATE public.exercises SET name = 'Barra rack trasero alternado zancada reverencia' WHERE id = '847d9c02-67b2-4797-8bbe-0313c98421fd';
-- Barra back rack alterno forward zancada
UPDATE public.exercises SET name = 'Barra rack trasero alternado zancada hacia adelante' WHERE id = '02b403a4-5304-4c40-85cc-8a85b32f31f2';
-- Barra back rack alterno lateral zancada
UPDATE public.exercises SET name = 'Barra rack trasero alternado zancada lateral' WHERE id = '00b88015-aa84-4211-a01f-f579512564a2';
-- Barra back rack alterno reverse zancada
UPDATE public.exercises SET name = 'Barra rack trasero alternado zancada hacia atrás' WHERE id = '95869c41-cad2-49c5-9310-65e49086face';
-- Barra back rack alterno russian subida al cajón
UPDATE public.exercises SET name = 'Barra rack trasero alternado subida al cajón rusa' WHERE id = 'ee89e9a3-dc3e-490c-a99e-214c9d05737d';
-- Barra back rack alterno subida al cajón
UPDATE public.exercises SET name = 'Barra rack trasero alternado subida al cajón' WHERE id = '2ec81392-c7c0-4549-b38f-e6ff4d24c9b9';
-- Barra back rack caminata cargada
UPDATE public.exercises SET name = 'Barra rack trasero caminata cargada' WHERE id = '9f9d35ad-1bce-4fd9-9ac4-4117e4e84d14';
-- Barra back rack cossack sentadilla
UPDATE public.exercises SET name = 'Barra rack trasero sentadilla cosaca' WHERE id = 'ae3178d3-c842-41f9-9483-da4d56c22b21';
-- Barra back rack curtsy zancada
UPDATE public.exercises SET name = 'Barra rack trasero zancada reverencia' WHERE id = '80ca3476-0428-4a7b-9bce-1ac32fd6cd07';
-- Barra back rack cyclist sentadilla
UPDATE public.exercises SET name = 'Barra rack trasero sentadilla ciclista' WHERE id = 'c1333560-c6e7-4ada-a680-f1a4ea78417e';
-- Barra back rack elevación de gemelos
UPDATE public.exercises SET name = 'Barra rack trasero elevación de gemelos' WHERE id = 'e70caed1-f835-41bf-b206-0461ed6153b7';
-- Barra back rack foot elevated cossack sentadilla
UPDATE public.exercises SET name = 'Barra rack trasero pie elevado sentadilla cosaca' WHERE id = 'b091332a-0e2e-47be-a669-678789c89597';
-- Barra back rack foot elevated knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Barra rack trasero pie elevado rodilla sobre punta sentadilla búlgara' WHERE id = '73c008d3-e923-4ee1-bbb2-12e982d00f62';
-- Barra back rack forward zancada
UPDATE public.exercises SET name = 'Barra rack trasero zancada hacia adelante' WHERE id = 'cd2af2bb-99f1-4813-8bae-beb6caee57f7';
-- Barra back rack isometric sentadilla búlgara elevación de gemelos
UPDATE public.exercises SET name = 'Barra rack trasero isometric sentadilla búlgara elevación de gemelos' WHERE id = '3afbd413-7856-44e2-b2ae-6f6446a72cf4';
-- Barra back rack isometric sentadilla búlgara foot elevated elevación de gemelos
UPDATE public.exercises SET name = 'Barra rack trasero isometric sentadilla búlgara pie elevado elevación de gemelos' WHERE id = '439a4914-7d18-41c8-8c88-b2fb8b3924c2';
-- Barra back rack knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Barra rack trasero rodilla sobre punta sentadilla búlgara' WHERE id = 'e7f5221f-9160-40d1-8686-0d3a3773d448';
-- Barra back rack lateral zancada
UPDATE public.exercises SET name = 'Barra rack trasero zancada lateral' WHERE id = '08b20543-9cec-4af9-a5ed-a9d282cce2d4';
-- Barra back rack low switch cossack sentadilla
UPDATE public.exercises SET name = 'Barra rack trasero sentadilla cosaca con cambio bajo sentadilla' WHERE id = 'de199550-26ed-4501-8ee5-a753de414f86';
-- Barra back rack marchar
UPDATE public.exercises SET name = 'Barra rack trasero marchar' WHERE id = 'bc8b8130-1446-4ce3-9006-5d5a03762939';
-- Barra back rack pies elevados elevación de gemelos
UPDATE public.exercises SET name = 'Barra rack trasero pies elevados elevación de gemelos' WHERE id = 'f0de099a-812a-4bec-9b12-59b46e8f8166';
-- Barra back rack pistol sentadilla
UPDATE public.exercises SET name = 'Barra rack trasero sentadilla pistola' WHERE id = '40225783-d991-4941-9588-f7f142da51a2';
-- Barra back rack reverse zancada
UPDATE public.exercises SET name = 'Barra rack trasero zancada hacia atrás' WHERE id = 'bc5482f0-238c-4867-9331-87c7d92e6817';
-- Barra back rack russian subida al cajón
UPDATE public.exercises SET name = 'Barra rack trasero subida al cajón rusa' WHERE id = 'a7277cb4-2087-492a-be20-7076bb719da6';
-- Barra back rack sentadilla búlgara
UPDATE public.exercises SET name = 'Barra rack trasero sentadilla búlgara' WHERE id = '98885943-f13c-4fb2-96eb-c40b5a261617';
-- Barra back rack sentadilla búlgara
UPDATE public.exercises SET name = 'Barra rack trasero sentadilla búlgara' WHERE id = '8dad8c9c-72c9-4b5c-97e2-07cbf57e0888';
-- Barra back rack subida al cajón
UPDATE public.exercises SET name = 'Barra rack trasero subida al cajón' WHERE id = '4f41bc0d-f6b6-4821-a594-611b2aeb8ec1';
-- Barra back rack walking zancada
UPDATE public.exercises SET name = 'Barra rack trasero zancada caminando' WHERE id = '3b2b4a38-4bee-4589-8584-bdd8fe6fd3a9';
-- Barra bicep curl
UPDATE public.exercises SET name = 'Barra curl de bíceps' WHERE id = '6697edd6-b1de-4f6e-8ca7-47663f091473';
-- Barra box back sentadilla
UPDATE public.exercises SET name = 'Barra box sentadilla trasera' WHERE id = 'c103e3a4-64a0-447e-9456-096987fbbff3';
-- Barra close grip decline press banca
UPDATE public.exercises SET name = 'Barra close grip press banca declinado' WHERE id = 'd4fbd981-de54-4a7f-a642-fc23209c905f';
-- Barra close grip incline flexión
UPDATE public.exercises SET name = 'Barra close grip inclinado flexión' WHERE id = '55822f1a-659b-487c-966f-909228712f0b';
-- Barra close grip incline press banca
UPDATE public.exercises SET name = 'Barra close grip press banca inclinado' WHERE id = '6f327fb7-7f8c-4559-bb87-903c9d91686c';
-- Barra cyclist thruster
UPDATE public.exercises SET name = 'Barra ciclista thruster' WHERE id = 'f1972ad8-8e8c-4c45-9d23-c111f2ff8c29';
-- Barra decline bench skull crusher
UPDATE public.exercises SET name = 'Barra banco declinado skull crusher' WHERE id = '0e4e5138-bbb7-4307-8d22-ef1753887df7';
-- Barra decline press banca
UPDATE public.exercises SET name = 'Barra press banca declinado' WHERE id = '69db348d-915a-4314-8fe5-c3ac63c82b5c';
-- Barra deficit arranque grip peso muerto
UPDATE public.exercises SET name = 'Barra deficit agarre de arranque peso muerto' WHERE id = '920f9f4e-ca72-4508-a387-9932d30a858e';
-- Barra empuje jerk
UPDATE public.exercises SET name = 'Barra push jerk' WHERE id = 'cda09378-4155-458a-adaa-b38ce9fcfbb4';
-- Barra empuje press
UPDATE public.exercises SET name = 'Barra push press' WHERE id = 'fbda6574-8391-4b91-b14c-cf6a9e7aa174';
-- Barra floor press
UPDATE public.exercises SET name = 'Barra press de suelo' WHERE id = '20e81ad1-7c53-4379-9711-1ad1a1d9a4f7';
-- Barra front rack alterno cossack sentadilla
UPDATE public.exercises SET name = 'Barra rack frontal alternado sentadilla cosaca' WHERE id = '5dd3d3e5-160a-41fe-9499-b1e62277af27';
-- Barra front rack alterno curtsy zancada
UPDATE public.exercises SET name = 'Barra rack frontal alternado zancada reverencia' WHERE id = '3af743b6-6e97-4898-a9c2-f13387f0fffe';
-- Barra front rack alterno forward zancada
UPDATE public.exercises SET name = 'Barra rack frontal alternado zancada hacia adelante' WHERE id = 'c925221e-ce06-47cb-bfcd-87639ee8683b';
-- Barra front rack alterno lateral zancada
UPDATE public.exercises SET name = 'Barra rack frontal alternado zancada lateral' WHERE id = 'ac6acf00-c9d4-4de3-acc8-988f9bcb556b';
-- Barra front rack alterno reverse zancada
UPDATE public.exercises SET name = 'Barra rack frontal alternado zancada hacia atrás' WHERE id = '2b38937e-fe9a-4a6f-8266-a925ac772024';
-- Barra front rack alterno russian subida al cajón
UPDATE public.exercises SET name = 'Barra rack frontal alternado subida al cajón rusa' WHERE id = 'a5885f3d-5bf5-4e76-88c6-2411e03b35a5';
-- Barra front rack alterno subida al cajón
UPDATE public.exercises SET name = 'Barra rack frontal alternado subida al cajón' WHERE id = 'a7e849e9-68ed-4842-8226-a4dad1c27d08';
-- Barra front rack caminata cargada
UPDATE public.exercises SET name = 'Barra rack frontal caminata cargada' WHERE id = '40f33489-4c3a-4320-a9a5-b4f0200da6bc';
-- Barra front rack cossack sentadilla
UPDATE public.exercises SET name = 'Barra rack frontal sentadilla cosaca' WHERE id = '17863991-aa97-4047-bff6-52bfbf6fb1d9';
-- Barra front rack curtsy zancada
UPDATE public.exercises SET name = 'Barra rack frontal zancada reverencia' WHERE id = 'edb65723-b4bc-47a6-83d6-9cbf5a5c6df1';
-- Barra front rack cyclist sentadilla
UPDATE public.exercises SET name = 'Barra rack frontal sentadilla ciclista' WHERE id = 'bccfbd3d-76d0-4523-97dc-143b44e061bf';
-- Barra front rack elevación de gemelos
UPDATE public.exercises SET name = 'Barra rack frontal elevación de gemelos' WHERE id = '43e2804a-d09e-45a0-a12e-cec25eeffaa1';
-- Barra front rack foot elevated cossack sentadilla
UPDATE public.exercises SET name = 'Barra rack frontal pie elevado sentadilla cosaca' WHERE id = '52b75de1-e0aa-40df-a9fa-54b948b2e37c';
-- Barra front rack foot elevated knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Barra rack frontal pie elevado rodilla sobre punta sentadilla búlgara' WHERE id = 'ede7f1bd-c177-4c48-bab2-cbc8d329fe97';
-- Barra front rack forward zancada
UPDATE public.exercises SET name = 'Barra rack frontal zancada hacia adelante' WHERE id = '8b69d817-1ec9-426f-9527-2ab405064aa7';
-- Barra front rack isometric sentadilla búlgara elevación de gemelos
UPDATE public.exercises SET name = 'Barra rack frontal isometric sentadilla búlgara elevación de gemelos' WHERE id = '1655ca79-764f-44b6-b594-6cd6f1992633';
-- Barra front rack isometric sentadilla búlgara foot elevated elevación de gemelos
UPDATE public.exercises SET name = 'Barra rack frontal isometric sentadilla búlgara pie elevado elevación de gemelos' WHERE id = '93b9aa4b-e0bc-4b5a-b36a-b2614f4a0f45';
-- Barra front rack knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Barra rack frontal rodilla sobre punta sentadilla búlgara' WHERE id = '871ab2d2-b875-479d-b34a-883dcd56f151';
-- Barra front rack lateral zancada
UPDATE public.exercises SET name = 'Barra rack frontal zancada lateral' WHERE id = '613421bf-07ac-42c2-9ce1-e3328391cc36';
-- Barra front rack low switch cossack sentadilla
UPDATE public.exercises SET name = 'Barra rack frontal sentadilla cosaca con cambio bajo sentadilla' WHERE id = '55e9ea10-6972-4963-8d02-9003904c7259';
-- Barra front rack marchar
UPDATE public.exercises SET name = 'Barra rack frontal marchar' WHERE id = '73249151-13f9-4b2a-a562-9d10527bb8da';
-- Barra front rack pause sentadilla
UPDATE public.exercises SET name = 'Barra rack frontal sentadilla con pausa' WHERE id = '12d957d1-22d9-4996-b838-ce2d82c1df18';
-- Barra front rack pies elevados elevación de gemelos
UPDATE public.exercises SET name = 'Barra rack frontal pies elevados elevación de gemelos' WHERE id = '39efc47b-ccfa-4e72-95f5-06d0ddfb3fad';
-- Barra front rack pistol sentadilla
UPDATE public.exercises SET name = 'Barra rack frontal sentadilla pistola' WHERE id = 'b4807566-628f-4f39-9795-0e4b07943d89';
-- Barra front rack reverse zancada
UPDATE public.exercises SET name = 'Barra rack frontal zancada hacia atrás' WHERE id = '7627eea3-9caf-4647-b88b-95c854d81dac';
-- Barra front rack russian subida al cajón
UPDATE public.exercises SET name = 'Barra rack frontal subida al cajón rusa' WHERE id = '63c395a1-b5e1-4b4b-bed1-b5d2dca691c8';
-- Barra front rack sentadilla
UPDATE public.exercises SET name = 'Barra rack frontal sentadilla' WHERE id = 'a2d95aa3-05d9-40e7-be9f-ef551ad9fb29';
-- Barra front rack sentadilla búlgara
UPDATE public.exercises SET name = 'Barra rack frontal sentadilla búlgara' WHERE id = 'e02f5a65-14ab-48a5-87f8-1961abcb35ac';
-- Barra front rack sentadilla búlgara
UPDATE public.exercises SET name = 'Barra rack frontal sentadilla búlgara' WHERE id = '92c6f153-d7dd-4183-9213-c18f2f8aa3ea';
-- Barra front rack subida al cajón
UPDATE public.exercises SET name = 'Barra rack frontal subida al cajón' WHERE id = '0bd9826f-b999-4e46-965d-e6be628ff77e';
-- Barra front rack walking zancada
UPDATE public.exercises SET name = 'Barra rack frontal zancada caminando' WHERE id = '57798cea-606e-49d6-9380-7933195aafc3';
-- Barra half kneeling press militar
UPDATE public.exercises SET name = 'Barra media rodilla en suelo press militar' WHERE id = '3d2d1237-1724-4bc2-820d-9d4d5610a63f';
-- Barra hang power arranque
UPDATE public.exercises SET name = 'Barra arranque colgante de fuerza' WHERE id = 'c63426f7-6088-4ab7-b8b3-cf9e823c1e2c';
-- Barra hang power cargada
UPDATE public.exercises SET name = 'Barra cargada colgante de fuerza' WHERE id = '675c0b05-40a9-422c-b273-03d2dcfa2f80';
-- Barra hang power cargada to empuje jerk
UPDATE public.exercises SET name = 'Barra cargada colgante de fuerza a push jerk' WHERE id = '66c8cfcc-877c-4c6b-817b-7ac3e8f0ce93';
-- Barra hang power cargada to empuje press
UPDATE public.exercises SET name = 'Barra cargada colgante de fuerza a push press' WHERE id = '8d2b7e7d-bc04-4caa-a7aa-ba61e6361756';
-- Barra hang power cargada to front rack sentadilla
UPDATE public.exercises SET name = 'Barra cargada colgante de fuerza a rack frontal sentadilla' WHERE id = 'dc18c7fc-0355-461e-afad-059d1666434d';
-- Barra hang power cargada to press militar
UPDATE public.exercises SET name = 'Barra cargada colgante de fuerza a press militar' WHERE id = '4c4ed75f-c040-4ef6-ac02-2938d89d9576';
-- Barra hang power cargada to sentadilla jerk
UPDATE public.exercises SET name = 'Barra cargada colgante de fuerza a jerk en sentadilla' WHERE id = '40187370-5af8-4ab3-a5df-f75739d2a913';
-- Barra hang power cargada to split jerk
UPDATE public.exercises SET name = 'Barra cargada colgante de fuerza a split jerk' WHERE id = 'c3bffad0-dd90-4fa2-aab4-6159a0cd6eaf';
-- Barra hang sentadilla cargada to empuje jerk
UPDATE public.exercises SET name = 'Barra hang sentadilla cargada a push jerk' WHERE id = '1d789b76-4119-439e-a438-fbcbf7d5a826';
-- Barra hang sentadilla cargada to empuje press
UPDATE public.exercises SET name = 'Barra hang sentadilla cargada a push press' WHERE id = '6291037d-688b-4ce1-b621-19fd77431536';
-- Barra hang sentadilla cargada to press militar
UPDATE public.exercises SET name = 'Barra hang sentadilla cargada a press militar' WHERE id = 'bfadcad9-4959-40f5-87f3-550107e93b55';
-- Barra hang sentadilla cargada to sentadilla jerk
UPDATE public.exercises SET name = 'Barra hang sentadilla cargada a jerk en sentadilla' WHERE id = '601267cb-f049-4505-9a48-ffaf7a405e47';
-- Barra hang sentadilla cargada to split jerk
UPDATE public.exercises SET name = 'Barra hang sentadilla cargada a split jerk' WHERE id = '4b78c14f-e04a-443a-bf29-3f02d6f30bde';
-- Barra hang sentadilla cargada to thruster
UPDATE public.exercises SET name = 'Barra hang sentadilla cargada a thruster' WHERE id = '3744a941-8411-4f9c-8bb7-74d47886e8ee';
-- Barra high bar back sentadilla
UPDATE public.exercises SET name = 'Barra barra alta sentadilla trasera' WHERE id = 'a06ad781-f387-4b54-9372-351bea697b6c';
-- Barra high bar pause back sentadilla
UPDATE public.exercises SET name = 'Barra barra alta sentadilla trasera con pausa' WHERE id = '0edc432a-eee9-49fc-bf39-e7413aaf073c';
-- Barra incline bench skull crusher
UPDATE public.exercises SET name = 'Barra banco inclinado skull crusher' WHERE id = '26f51041-80fd-4d88-a6f1-02d4bfcf1e95';
-- Barra incline flexión
UPDATE public.exercises SET name = 'Barra inclinado flexión' WHERE id = 'e3251d7b-4b2e-4004-8446-6ad1d2256557';
-- Barra incline press banca
UPDATE public.exercises SET name = 'Barra press banca inclinado' WHERE id = 'a0d83d7e-c7fe-44a7-94b6-3fac4aa9e56e';
-- Barra inverted remo
UPDATE public.exercises SET name = 'Barra remo invertido' WHERE id = 'c31a4b76-a2cf-4cd6-9d59-395272ad6e01';
-- Barra knee over toe sentadilla búlgara thruster
UPDATE public.exercises SET name = 'Barra rodilla sobre punta sentadilla búlgara thruster' WHERE id = 'c8f5df1e-3958-4124-9ac7-9df45a978945';
-- Barra kneeling roll-out
UPDATE public.exercises SET name = 'Barra arrodillado roll-out' WHERE id = 'fc936d0b-4b8c-45c2-a556-afdcb0e59729';
-- Barra low bar back sentadilla
UPDATE public.exercises SET name = 'Barra barra baja sentadilla trasera' WHERE id = 'd5d193d7-a2a4-47a4-888b-51a29c9219b1';
-- Barra low bar cyclist sentadilla
UPDATE public.exercises SET name = 'Barra barra baja sentadilla ciclista' WHERE id = 'a119e043-03bd-44b3-b845-d1cb66df5a1d';
-- Barra low bar pause back sentadilla
UPDATE public.exercises SET name = 'Barra barra baja sentadilla trasera con pausa' WHERE id = 'aa9370f5-d442-49e7-a256-bb8aa53822ce';
-- Barra overhead alterno cossack sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza alternado sentadilla cosaca' WHERE id = '6508fb4a-e4f9-4d8b-8c23-4cbbaf4b62b9';
-- Barra overhead alterno curtsy zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza alternado zancada reverencia' WHERE id = '27e2829b-0846-4695-933c-ac39a54bb7e0';
-- Barra overhead alterno forward zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza alternado zancada hacia adelante' WHERE id = '537de51b-5def-43f3-ae64-e6fb034c103c';
-- Barra overhead alterno lateral zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza alternado zancada lateral' WHERE id = '13a57c15-86c9-493d-9241-3eb0c00c067c';
-- Barra overhead alterno reverse zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza alternado zancada hacia atrás' WHERE id = 'cd98a174-477d-42ed-b6a3-174b8adb1d45';
-- Barra overhead alterno russian subida al cajón
UPDATE public.exercises SET name = 'Barra sobre la cabeza alternado subida al cajón rusa' WHERE id = '010cee23-b417-4336-b1b0-4dfa4737480e';
-- Barra overhead alterno subida al cajón
UPDATE public.exercises SET name = 'Barra sobre la cabeza alternado subida al cajón' WHERE id = '2eafe5e5-abff-4ee5-a745-d8f23e757471';
-- Barra overhead caminata cargada
UPDATE public.exercises SET name = 'Barra sobre la cabeza caminata cargada' WHERE id = '9bc4a4cd-d2d8-4d28-9c35-1bebaa94f806';
-- Barra overhead cossack sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla cosaca' WHERE id = '751534f7-767d-440e-bd2d-f0f3dbddc5aa';
-- Barra overhead curtsy zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza zancada reverencia' WHERE id = '8f3e2e1c-ae22-42da-bed8-357eac80772b';
-- Barra overhead cyclist sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla ciclista' WHERE id = 'd33e69a5-9ac5-400c-99e3-2f166e6053af';
-- Barra overhead foot elevated cossack sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza pie elevado sentadilla cosaca' WHERE id = '0939e95a-be10-4efd-8476-a9942f01ff47';
-- Barra overhead foot elevated knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Barra sobre la cabeza pie elevado rodilla sobre punta sentadilla búlgara' WHERE id = '352d522d-d899-43c0-a18e-d46cb8893a97';
-- Barra overhead forward zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza zancada hacia adelante' WHERE id = 'f3342530-6de4-4dd5-a9d3-3dd7800058e6';
-- Barra overhead knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Barra sobre la cabeza rodilla sobre punta sentadilla búlgara' WHERE id = '7da851ef-13f8-401e-b622-10cc17bc74f9';
-- Barra overhead lateral zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza zancada lateral' WHERE id = '10371ae4-6ef1-44d8-941c-0fb2d960e61b';
-- Barra overhead low switch cossack sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla cosaca con cambio bajo sentadilla' WHERE id = '58706eda-525a-448a-b02f-7f2e48045393';
-- Barra overhead marchar
UPDATE public.exercises SET name = 'Barra sobre la cabeza marchar' WHERE id = '2fd8dbfe-0d87-4fdf-8696-49843e30a379';
-- Barra overhead pause sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla con pausa' WHERE id = '56a7070b-dae6-4ffb-b134-61bdea99f141';
-- Barra overhead pistol sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla pistola' WHERE id = 'a5dd9b48-128e-4b9c-915a-396552d9db04';
-- Barra overhead reverse zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza zancada hacia atrás' WHERE id = '24b5a98f-92d8-4220-8512-93fb2e997437';
-- Barra overhead russian subida al cajón
UPDATE public.exercises SET name = 'Barra sobre la cabeza subida al cajón rusa' WHERE id = '8d823966-7efd-44f6-bacb-f5b53cc97f48';
-- Barra overhead sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla' WHERE id = '070811b6-6fb4-4fb0-b16e-24359c7357c3';
-- Barra overhead sentadilla búlgara
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla búlgara' WHERE id = 'cee8096d-1033-4d6f-af74-8a275a2a801b';
-- Barra overhead sentadilla búlgara
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla búlgara' WHERE id = '9dc047d3-2cc8-4979-a03a-032afbebd572';
-- Barra overhead subida al cajón
UPDATE public.exercises SET name = 'Barra sobre la cabeza subida al cajón' WHERE id = '039b29c3-5d6e-43d0-9fba-82442fc62f0b';
-- Barra overhead toe balance sentadilla
UPDATE public.exercises SET name = 'Barra sobre la cabeza sentadilla en punta de pie' WHERE id = '09bb89f9-b2fd-4b8c-a572-88ba01cc349d';
-- Barra overhead walking zancada
UPDATE public.exercises SET name = 'Barra sobre la cabeza zancada caminando' WHERE id = 'e22f6f2a-2c30-4903-993a-9814f00b7428';
-- Barra pendlay remo
UPDATE public.exercises SET name = 'Barra remo Pendlay' WHERE id = '66434d26-c396-4c58-87d7-f8c90adf40c8';
-- Barra pies elevados inverted remo
UPDATE public.exercises SET name = 'Barra pies elevados remo invertido' WHERE id = 'e23284b5-fca0-4d70-813a-5c716b31d9ea';
-- Barra pies elevados puente de glúteos
UPDATE public.exercises SET name = 'Barra puente de glúteos con pies elevados' WHERE id = '42d0adc0-6bbd-488b-8197-e40b68738463';
-- Barra power arranque
UPDATE public.exercises SET name = 'Barra arranque de fuerza' WHERE id = '062a334f-71f6-4a1c-b424-05db48ba1014';
-- Barra power cargada
UPDATE public.exercises SET name = 'Barra cargada de fuerza' WHERE id = '539deb5d-c155-4781-9f9a-74a86a77484b';
-- Barra power cargada to empuje jerk
UPDATE public.exercises SET name = 'Barra cargada de fuerza a push jerk' WHERE id = 'ac37c822-8d5d-4d1c-90ee-86881a89e958';
-- Barra power cargada to empuje press
UPDATE public.exercises SET name = 'Barra cargada de fuerza a push press' WHERE id = '322844ed-a1c7-44ce-a91f-922f79a91b8d';
-- Barra power cargada to front rack sentadilla
UPDATE public.exercises SET name = 'Barra cargada de fuerza a rack frontal sentadilla' WHERE id = '9d9fafbc-6fd7-45ee-a205-5489781c094f';
-- Barra power cargada to press militar
UPDATE public.exercises SET name = 'Barra cargada de fuerza a press militar' WHERE id = '3b36db19-e317-41c7-a84b-74dc869d8da9';
-- Barra power cargada to sentadilla jerk
UPDATE public.exercises SET name = 'Barra cargada de fuerza a jerk en sentadilla' WHERE id = '008fa0f7-6d22-4b09-8c85-8b69d240711e';
-- Barra power cargada to split jerk
UPDATE public.exercises SET name = 'Barra cargada de fuerza a split jerk' WHERE id = '2e493057-4051-4c59-a8d2-e7719f0ff7ba';
-- Barra power jerk
UPDATE public.exercises SET name = 'Barra jerk de fuerza' WHERE id = '7dc70c27-e713-46b7-9ad6-bfb81602810b';
-- Barra prone remo
UPDATE public.exercises SET name = 'Barra remo en banco prono' WHERE id = '6918e89d-0a93-4b02-9ad1-3eeb25a831a4';
-- Barra reverse grip bicep curl
UPDATE public.exercises SET name = 'Barra inverso grip curl de bíceps' WHERE id = 'da5d9866-af0d-415e-ba0c-090e9738c5aa';
-- Barra reverse grip decline press banca
UPDATE public.exercises SET name = 'Barra inverso grip press banca declinado' WHERE id = '03e3b925-d697-43f7-97c0-74ef413fc763';
-- Barra reverse grip elevación frontal
UPDATE public.exercises SET name = 'Barra inverso grip elevación frontal' WHERE id = '13df3013-3bc1-4fd7-8c56-92e54730ddfb';
-- Barra reverse grip incline flexión
UPDATE public.exercises SET name = 'Barra inverso grip inclinado flexión' WHERE id = '9671efc0-fcd6-47f3-ab87-db50aa407fbb';
-- Barra reverse grip incline press banca
UPDATE public.exercises SET name = 'Barra inverso grip press banca inclinado' WHERE id = '2d4a0947-230d-4042-bdc4-62171f4cbfa8';
-- Barra reverse grip press banca
UPDATE public.exercises SET name = 'Barra inverso grip press banca' WHERE id = '55f8cee6-1108-4b23-838e-9d2eba65abd6';
-- Barra reverse grip press militar
UPDATE public.exercises SET name = 'Barra inverso grip press militar' WHERE id = '498c4e20-2c2a-4159-8630-3e043fd42e4d';
-- Barra reverse grip remo inclinado
UPDATE public.exercises SET name = 'Barra inverso grip remo inclinado' WHERE id = 'd3026187-0196-428b-9589-6e9d6b37784b';
-- Barra seated cuban rotación
UPDATE public.exercises SET name = 'Barra sentado cuban rotación' WHERE id = '839f6916-8b2b-4cf3-880a-2685fa0671ce';
-- Barra seated elevación de gemelos
UPDATE public.exercises SET name = 'Barra sentado elevación de gemelos' WHERE id = '4b9695ea-4548-4f2c-b605-502395708cdb';
-- Barra seated good morning
UPDATE public.exercises SET name = 'Barra sentado good morning' WHERE id = 'f224aa50-e1fe-4f06-b542-b83d433dadf7';
-- Barra seated overhead tricep extensión
UPDATE public.exercises SET name = 'Barra sentado sobre la cabeza tricep extensión' WHERE id = 'f022045d-d8d9-4f67-8f4c-273cfed00c9a';
-- Barra seated pies elevados elevación de gemelos
UPDATE public.exercises SET name = 'Barra sentado pies elevados elevación de gemelos' WHERE id = 'ed0fc24f-87cd-4c0d-a1da-4b7dbf87dbc9';
-- Barra seated press militar
UPDATE public.exercises SET name = 'Barra sentado press militar' WHERE id = 'bd09b44e-413c-41ea-9618-e2db322e3368';
-- Barra seated reverse grip press militar
UPDATE public.exercises SET name = 'Barra sentado inverso grip press militar' WHERE id = '7c3d903f-0791-4954-9172-99cc0feb62a7';
-- Barra seated reverse grip wrist curl
UPDATE public.exercises SET name = 'Barra sentado inverso grip wrist curl' WHERE id = '41e7a03d-a2ae-4119-8140-add150f74159';
-- Barra seated wrist curl
UPDATE public.exercises SET name = 'Barra sentado wrist curl' WHERE id = '5baa3789-3b2a-40a4-a882-773be1e26e64';
-- Barra sentadilla cargada to empuje jerk
UPDATE public.exercises SET name = 'Barra sentadilla cargada a push jerk' WHERE id = 'a038a018-f023-4607-8b75-28b9c27d4c52';
-- Barra sentadilla cargada to empuje press
UPDATE public.exercises SET name = 'Barra sentadilla cargada a push press' WHERE id = '36794ed3-e2cb-4d72-abe5-60bd4d850600';
-- Barra sentadilla cargada to press militar
UPDATE public.exercises SET name = 'Barra sentadilla cargada a press militar' WHERE id = '3f1455d1-5f5c-4666-9a4e-d43679e9d9c6';
-- Barra sentadilla cargada to sentadilla jerk
UPDATE public.exercises SET name = 'Barra sentadilla cargada a jerk en sentadilla' WHERE id = 'd27d3a5d-35de-4f24-83d3-3fa40fd5a193';
-- Barra sentadilla cargada to split jerk
UPDATE public.exercises SET name = 'Barra sentadilla cargada a split jerk' WHERE id = '46dcd3d6-e7b4-4079-b13b-20a03370c950';
-- Barra sentadilla cargada to thruster
UPDATE public.exercises SET name = 'Barra sentadilla cargada a thruster' WHERE id = 'd846d3bb-6eb2-4da5-980e-a23e3890a88a';
-- Barra sentadilla jerk
UPDATE public.exercises SET name = 'Barra jerk en sentadilla' WHERE id = '4fa910c5-6cb4-445d-9664-23d11a0e49c7';
-- Barra spider curl
UPDATE public.exercises SET name = 'Barra curl spider' WHERE id = '3604ddf3-cfb1-4bd8-93ea-15886c158dce';
-- Barra staggered stance empuje press
UPDATE public.exercises SET name = 'Barra staggered stance push press' WHERE id = '2b618330-b6a2-4708-a037-cb15b5183165';
-- Barra standing overhead tricep extensión
UPDATE public.exercises SET name = 'Barra de pie sobre la cabeza tricep extensión' WHERE id = '0938af90-92ec-44ff-b748-bf28766a4de4';
-- Barra standing roll-out
UPDATE public.exercises SET name = 'Barra de pie roll-out' WHERE id = '2e63613e-c0ef-470e-a781-7c0d078b0148';
-- Barra sumo back sentadilla
UPDATE public.exercises SET name = 'Barra sumo sentadilla trasera' WHERE id = 'fad0c8ed-b92d-42a8-9666-281c6a7d537f';
-- Barra tall kneeling bicep curl
UPDATE public.exercises SET name = 'Barra arrodillado curl de bíceps' WHERE id = 'bf297544-2266-4cc5-a93e-13492edf26ab';
-- Barra tall kneeling cuban rotación
UPDATE public.exercises SET name = 'Barra arrodillado cuban rotación' WHERE id = '721b6672-0ec2-41f1-b25a-14b254fa54df';
-- Barra tall kneeling overhead tricep extensión
UPDATE public.exercises SET name = 'Barra arrodillado sobre la cabeza tricep extensión' WHERE id = 'e66afd49-bd61-424e-a24b-ca3e519a919f';
-- Barra tall kneeling press militar
UPDATE public.exercises SET name = 'Barra arrodillado press militar' WHERE id = '3cd7f96f-f3fd-4e56-a708-f6fcf98eb79b';
-- Barra tall kneeling reverse grip bicep curl
UPDATE public.exercises SET name = 'Barra arrodillado inverso grip curl de bíceps' WHERE id = '63ae7b57-b23e-41a6-8b3e-da1c660cf439';
-- Barra una pierna bent knee bicep curl
UPDATE public.exercises SET name = 'Barra una pierna rodilla flexionada curl de bíceps' WHERE id = 'deb6fdec-822b-491e-822a-19229dfcdef2';
-- Barra una pierna standing bent knee press militar
UPDATE public.exercises SET name = 'Barra una pierna de pie rodilla flexionada press militar' WHERE id = 'c7452f5b-c90e-4991-b863-5a97c5e067eb';
-- Barra zercher alterno cossack sentadilla
UPDATE public.exercises SET name = 'Barra zercher alternado sentadilla cosaca' WHERE id = '7d11f561-5a24-424d-a7b7-8c112cba347c';
-- Barra zercher alterno curtsy zancada
UPDATE public.exercises SET name = 'Barra zercher alternado zancada reverencia' WHERE id = '7d2217c7-c1dc-46b8-82af-95586e1f1960';
-- Barra zercher alterno forward zancada
UPDATE public.exercises SET name = 'Barra zercher alternado zancada hacia adelante' WHERE id = 'a6cb7edc-58a8-4bc4-afd7-8dcb22671c15';
-- Barra zercher alterno lateral zancada
UPDATE public.exercises SET name = 'Barra zercher alternado zancada lateral' WHERE id = '8cb52dbf-9775-4989-92f0-cfdc1b093e20';
-- Barra zercher alterno reverse zancada
UPDATE public.exercises SET name = 'Barra zercher alternado zancada hacia atrás' WHERE id = 'aa7e5449-88d6-4307-81fc-b449d153cdc6';
-- Barra zercher alterno russian subida al cajón
UPDATE public.exercises SET name = 'Barra zercher alternado subida al cajón rusa' WHERE id = 'd30e3a66-a511-4ce0-b869-dd7442474517';
-- Barra zercher alterno subida al cajón
UPDATE public.exercises SET name = 'Barra zercher alternado subida al cajón' WHERE id = '061c5662-a464-49f7-a18a-fcf5a27e4001';
-- Barra zercher cossack sentadilla
UPDATE public.exercises SET name = 'Barra zercher sentadilla cosaca' WHERE id = 'c97cd7ef-181b-44dc-80ab-b1f49ab11794';
-- Barra zercher curtsy zancada
UPDATE public.exercises SET name = 'Barra zercher zancada reverencia' WHERE id = 'b6f52038-1367-4658-8b54-da7dea255c7d';
-- Barra zercher cyclist sentadilla
UPDATE public.exercises SET name = 'Barra zercher sentadilla ciclista' WHERE id = '01adf668-895f-4e75-82c0-4bedf04b2392';
-- Barra zercher foot elevated cossack sentadilla
UPDATE public.exercises SET name = 'Barra zercher pie elevado sentadilla cosaca' WHERE id = 'e7e7896a-f7c5-447c-a72f-94ad5f6a114b';
-- Barra zercher foot elevated knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Barra zercher pie elevado rodilla sobre punta sentadilla búlgara' WHERE id = '69102699-30d5-4ba3-9f84-bb4d849a37da';
-- Barra zercher forward zancada
UPDATE public.exercises SET name = 'Barra zercher zancada hacia adelante' WHERE id = '927fd8ee-e93e-459d-b704-2a77ac51f5b9';
-- Barra zercher knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Barra zercher rodilla sobre punta sentadilla búlgara' WHERE id = '7bd22639-c879-46c5-b3c3-3fbf5a878045';
-- Barra zercher lateral zancada
UPDATE public.exercises SET name = 'Barra zercher zancada lateral' WHERE id = '7db2cdf6-bb52-4bf7-a961-dcc9e64f684b';
-- Barra zercher low switch cossack sentadilla
UPDATE public.exercises SET name = 'Barra zercher sentadilla cosaca con cambio bajo sentadilla' WHERE id = 'ca811573-10eb-4da0-9dea-5c4d21e8f4bb';
-- Barra zercher pistol sentadilla
UPDATE public.exercises SET name = 'Barra zercher sentadilla pistola' WHERE id = '02da3000-e439-422a-80f6-614e22b5cabb';
-- Barra zercher reverse zancada
UPDATE public.exercises SET name = 'Barra zercher zancada hacia atrás' WHERE id = '8930c8c7-1800-4dd5-bbd1-c8b2d42ba08a';
-- Barra zercher russian subida al cajón
UPDATE public.exercises SET name = 'Barra zercher subida al cajón rusa' WHERE id = 'd9e8f11d-7d0b-4b70-8cef-9980039734c8';
-- Barra zercher walking zancada
UPDATE public.exercises SET name = 'Barra zercher zancada caminando' WHERE id = '0b7dae05-6ce4-49dd-8851-7afcb9a34b69';
-- Barra zombie cyclist sentadilla
UPDATE public.exercises SET name = 'Barra zombie sentadilla ciclista' WHERE id = '1d0a5a8f-8301-4c17-aafa-5ef8c3c4044d';
-- Barra zombie pistol sentadilla
UPDATE public.exercises SET name = 'Barra zombie sentadilla pistola' WHERE id = 'e314a282-2da0-47c8-93a8-e311a2dedd5d';
-- Barra zombie walking zancada
UPDATE public.exercises SET name = 'Barra zombie zancada caminando' WHERE id = 'cc1df894-d3be-4951-92cf-765b78e299ca';
-- Battle rope alterno cossack sentadilla alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla alternado sentadilla cosaca ola alternada' WHERE id = 'b1315b6c-6f21-4b8e-af08-c221a69bbd6b';
-- Battle rope alterno inward circle
UPDATE public.exercises SET name = 'Cuerda de batalla alternado círculo hacia adentro' WHERE id = '3c6df5dc-b250-47bc-8738-d2109e4b55e0';
-- Battle rope alterno lateral zancada alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla alternado zancada lateral ola alternada' WHERE id = '5e285bfd-15a4-40bb-9087-3409fdcd27cc';
-- Battle rope alterno outward circle
UPDATE public.exercises SET name = 'Cuerda de batalla alternado círculo hacia afuera' WHERE id = '1d3d2c28-23ae-4368-8384-0fb4d3239633';
-- Battle rope alterno reverse zancada alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla alternado zancada hacia atrás ola alternada' WHERE id = 'f02e334c-b4ef-4900-af43-4817e1fdc273';
-- Battle rope alterno sentadilla búlgara jump alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla alternado sentadilla búlgara salto ola alternada' WHERE id = '940b2d4c-3468-4a1f-af29-9a94ce7b3a26';
-- Battle rope alterno sentadilla búlgara jump power slam
UPDATE public.exercises SET name = 'Cuerda de batalla alternado sentadilla búlgara salto slam explosivo' WHERE id = '32d4f73d-8bf2-41a0-b15d-cafe7b3a7e87';
-- Battle rope alterno side slam
UPDATE public.exercises SET name = 'Cuerda de batalla alternado slam lateral' WHERE id = '256b3fc1-1000-49b4-8942-31bc82cd6bee';
-- Battle rope alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla ola alternada' WHERE id = '6c4b8d05-4a4e-436b-9a1a-048c97ff14ea';
-- Battle rope clap
UPDATE public.exercises SET name = 'Cuerda de batalla clap' WHERE id = '44940813-e188-4850-84c1-c76778b2ad24';
-- Battle rope double wave
UPDATE public.exercises SET name = 'Cuerda de batalla doble wave' WHERE id = 'f7486066-93be-4ac2-b269-910f3665f23c';
-- Battle rope giro ruso
UPDATE public.exercises SET name = 'Cuerda de batalla giro ruso' WHERE id = '1738753c-f133-410f-962f-f8215063ffc1';
-- Battle rope in and out sentadilla jump alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla adentro y afuera sentadilla salto ola alternada' WHERE id = '04cd2232-54fe-4010-9658-e6fb1bbc9f6c';
-- Battle rope in and out sentadilla jump power slam
UPDATE public.exercises SET name = 'Cuerda de batalla adentro y afuera sentadilla salto slam explosivo' WHERE id = '2ae52b69-521f-4e6e-b834-ef9feec2f078';
-- Battle rope inward circle
UPDATE public.exercises SET name = 'Cuerda de batalla círculo hacia adentro' WHERE id = '80ae0d62-a522-469a-84c6-69aeae9688a6';
-- Battle rope isometric sentadilla búlgara alterno side slam
UPDATE public.exercises SET name = 'Cuerda de batalla isometric sentadilla búlgara alternado slam lateral' WHERE id = '7a1ae019-5ad9-4bab-95ac-06e366290419';
-- Battle rope isometric sentadilla búlgara alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla isometric sentadilla búlgara ola alternada' WHERE id = '41f71c42-2348-4342-a925-e4b6201ee317';
-- Battle rope isometric sentadilla búlgara power slam
UPDATE public.exercises SET name = 'Cuerda de batalla isometric sentadilla búlgara slam explosivo' WHERE id = '50c69f16-9d04-4511-b242-dc67953615d4';
-- Battle rope jumping jack
UPDATE public.exercises SET name = 'Cuerda de batalla salto de tijera' WHERE id = '226b80a0-c857-4af8-9c7d-79300437a27c';
-- Battle rope low switch cossack sentadilla alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla sentadilla cosaca con cambio bajo sentadilla ola alternada' WHERE id = 'c8b9825f-7785-4513-b9de-9bc842c87621';
-- Battle rope outward circle
UPDATE public.exercises SET name = 'Cuerda de batalla círculo hacia afuera' WHERE id = 'b74102bb-9697-418a-9017-927a5a45f21d';
-- Battle rope pies elevados giro ruso
UPDATE public.exercises SET name = 'Cuerda de batalla pies elevados giro ruso' WHERE id = '8108451f-205b-470f-b993-f349db52c98a';
-- Battle rope power slam
UPDATE public.exercises SET name = 'Cuerda de batalla slam explosivo' WHERE id = '4cc07fdc-53a8-427e-a5e0-e49ba30b4f6d';
-- Battle rope power slam to Burpee
UPDATE public.exercises SET name = 'Cuerda de batalla slam explosivo a Burpee' WHERE id = '2375428f-e3ff-4189-a6af-1bc7e20a8ccb';
-- Battle rope sentadilla jump alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla sentadilla salto ola alternada' WHERE id = 'ee9d7b4f-fa99-4f79-ad45-c654664ee427';
-- Battle rope sentadilla jump power slam
UPDATE public.exercises SET name = 'Cuerda de batalla sentadilla salto slam explosivo' WHERE id = '00c1a164-09bb-464c-ba8c-a1ae7a60035c';
-- Battle rope una pierna standing alterno wave
UPDATE public.exercises SET name = 'Cuerda de batalla una pierna de pie ola alternada' WHERE id = '32e33056-483b-4c32-8d20-9c8c9b68fd94';
-- Battle rope una pierna standing clap
UPDATE public.exercises SET name = 'Cuerda de batalla una pierna de pie clap' WHERE id = '211d9cb8-be9f-41e3-8cb8-b1fdc615592a';
-- Battle rope una pierna standing double wave
UPDATE public.exercises SET name = 'Cuerda de batalla una pierna de pie doble wave' WHERE id = '33aced4a-639c-47b5-8b3b-a019530064c2';
-- Battle rope una pierna standing power slam
UPDATE public.exercises SET name = 'Cuerda de batalla una pierna de pie slam explosivo' WHERE id = '97461801-2d96-4744-8f01-fa82336aede0';
-- Bulgarian bag alterno forward zancada with rotación
UPDATE public.exercises SET name = 'Bulgarian bag alternado zancada hacia adelante con rotación' WHERE id = '9753de2d-454f-478f-a571-306847d9b28d';
-- Bulgarian bag alterno rotational arranque
UPDATE public.exercises SET name = 'Bulgarian bag alternado rotacional arranque' WHERE id = '53c76e9b-42c4-4505-978c-ef83cb4a8c65';
-- Bulgarian bag alterno side balanceo sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag alternado balanceo lateral sentadilla' WHERE id = '819d4b8b-13d4-48b7-ac35-c844520593d1';
-- Bulgarian bag alterno spin
UPDATE public.exercises SET name = 'Bulgarian bag alternado spin' WHERE id = 'fcbd4742-dfb5-4ffd-b0a0-4f620009e5f3';
-- Bulgarian bag alterno spin to side balanceo sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag alternado spin a balanceo lateral sentadilla' WHERE id = '786886ee-676c-494b-952f-d545a89bce41';
-- Bulgarian bag back rack alterno cossack sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero alternado sentadilla cosaca' WHERE id = '3df6a67e-385e-42dc-addd-20d4ba9822d9';
-- Bulgarian bag back rack alterno curtsy zancada
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero alternado zancada reverencia' WHERE id = 'fbbab4d8-68ef-4bcd-b6a7-e5fc268f777b';
-- Bulgarian bag back rack alterno forward zancada
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero alternado zancada hacia adelante' WHERE id = 'dab62299-953c-4bb6-8433-1c3c6ece892d';
-- Bulgarian bag back rack alterno lateral zancada
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero alternado zancada lateral' WHERE id = 'ef1d43b7-bd24-4397-9e5b-041fa1be77fe';
-- Bulgarian bag back rack alterno russian subida al cajón
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero alternado subida al cajón rusa' WHERE id = 'e20ae80e-4c69-43e8-8de4-787be196ada3';
-- Bulgarian bag back rack alterno subida al cajón
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero alternado subida al cajón' WHERE id = 'a1fdfb40-7d86-4cdf-8615-0d0d114298c2';
-- Bulgarian bag back rack cossack sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero sentadilla cosaca' WHERE id = 'd24cbac5-de08-41b9-87ad-a30fc7098fb2';
-- Bulgarian bag back rack curtsy zancada
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero zancada reverencia' WHERE id = 'e7071b48-bfe2-43d3-9aef-68713caadc42';
-- Bulgarian bag back rack cyclist sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero sentadilla ciclista' WHERE id = '5655b0f4-3775-48a2-8ad0-ef49e50099a9';
-- Bulgarian bag back rack foot elevated cossack sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero pie elevado sentadilla cosaca' WHERE id = '67f09dc2-f9c6-4c95-ae03-472479c7972f';
-- Bulgarian bag back rack foot elevated knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero pie elevado rodilla sobre punta sentadilla búlgara' WHERE id = 'e40f851f-6a28-4928-90bd-6580b6a30820';
-- Bulgarian bag back rack forward zancada
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero zancada hacia adelante' WHERE id = '84f078d5-92d7-486e-a831-232c44a4c494';
-- Bulgarian bag back rack knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero rodilla sobre punta sentadilla búlgara' WHERE id = 'cd051622-e554-4281-82b8-a2c652d7a7ef';
-- Bulgarian bag back rack lateral zancada
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero zancada lateral' WHERE id = 'd92ef326-992d-40fa-9387-9369ea476a77';
-- Bulgarian bag back rack low switch cossack sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero sentadilla cosaca con cambio bajo sentadilla' WHERE id = '8c0a0d89-f1d3-4307-837a-6fbe085a48ef';
-- Bulgarian bag back rack marchar
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero marchar' WHERE id = 'b7ade0e0-8b26-42be-b1a2-7bde623cb08e';
-- Bulgarian bag back rack reverse zancada
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero zancada hacia atrás' WHERE id = '6aaa5405-9cf5-4ab4-bd38-995674f92a47';
-- Bulgarian bag back rack russian subida al cajón
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero subida al cajón rusa' WHERE id = '287703e6-e751-42f8-87bb-575544a4b5e7';
-- Bulgarian bag back rack sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero sentadilla' WHERE id = 'c751d1fa-d240-453b-a617-988aa3749c6b';
-- Bulgarian bag back rack sentadilla búlgara
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero sentadilla búlgara' WHERE id = '473593a2-fa9d-4ffc-8c9d-ef1b3e0a8006';
-- Bulgarian bag back rack sentadilla búlgara
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero sentadilla búlgara' WHERE id = '82d48711-de19-471a-8d85-5bab2c684040';
-- Bulgarian bag back rack subida al cajón
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero subida al cajón' WHERE id = '32b496da-e5da-4dd9-9be3-7f34f7ae33f5';
-- Bulgarian bag back rack walking zancada
UPDATE public.exercises SET name = 'Bulgarian bag rack trasero zancada caminando' WHERE id = '78c557d5-a2d1-4415-b8ac-bdf4b0547765';
-- Bulgarian bag front rack sentadilla
UPDATE public.exercises SET name = 'Bulgarian bag rack frontal sentadilla' WHERE id = '58d02e8e-d08d-439c-b93f-850d200e57f2';
-- Bulgarian bag overhead marchar
UPDATE public.exercises SET name = 'Bulgarian bag sobre la cabeza marchar' WHERE id = '55667de2-2cab-4bb7-af71-2f3c49f0656a';
-- Bulgarian bag side to side balanceo
UPDATE public.exercises SET name = 'Bulgarian bag side a balanceo lateral' WHERE id = '4ea71ed8-f669-4476-9716-616b85bf6e71';
-- Cable half kneeling jalón a la cara
UPDATE public.exercises SET name = 'Cable media rodilla en suelo jalón a la cara' WHERE id = 'f363fda5-27cf-4def-91bd-013b59af39cd';
-- Cable half kneeling pallof press
UPDATE public.exercises SET name = 'Cable media rodilla en suelo pallof press' WHERE id = '1f471d93-e270-464c-8b71-ee174310a371';
-- Cable kneeling crunch
UPDATE public.exercises SET name = 'Cable arrodillado crunch' WHERE id = 'a2f93986-6926-44e7-9d21-977a1decd819';
-- Cable reverse crunch
UPDATE public.exercises SET name = 'Cable inverso crunch' WHERE id = 'a929eecf-4b2e-4c42-8e7d-1a97172a5444';
-- Cable reverse grip jalón al pecho
UPDATE public.exercises SET name = 'Cable inverso grip jalón al pecho' WHERE id = '1ee34f73-45d2-454d-9068-7dbf2eb9c242';
-- Cable rope decline bench skull crusher
UPDATE public.exercises SET name = 'Cable rope banco declinado skull crusher' WHERE id = 'ef893823-59c7-4b21-8076-e90ef07177ed';
-- Cable rope half kneeling high to low corte
UPDATE public.exercises SET name = 'Cable rope media rodilla en suelo high a low corte' WHERE id = 'aa8053e2-6b86-46ac-a250-926d9ea6376f';
-- Cable rope half kneeling low to high corte
UPDATE public.exercises SET name = 'Cable rope media rodilla en suelo low a high corte' WHERE id = '411ff3d9-bf65-4751-a32d-f8c49f47030d';
-- Cable rope half kneeling rotación
UPDATE public.exercises SET name = 'Cable rope media rodilla en suelo rotación' WHERE id = '07564334-6522-44ea-b4e9-c66408f78005';
-- Cable rope hammer curl
UPDATE public.exercises SET name = 'Cable rope curl martillo' WHERE id = '05f3b3f4-d8b7-47c9-9783-4d1fed30772f';
-- Cable rope incline bench skull crusher
UPDATE public.exercises SET name = 'Cable rope banco inclinado skull crusher' WHERE id = '5b9df0d3-5b19-4b52-abf8-528d155e67e4';
-- Cable rope incline bench tricep pushdown
UPDATE public.exercises SET name = 'Cable rope banco inclinado tricep pushdown' WHERE id = '2d4596ef-0728-4b51-93a7-2ad53649bb4b';
-- Cable rope isometric sentadilla búlgara high to low corte
UPDATE public.exercises SET name = 'Cable rope isometric sentadilla búlgara high a low corte' WHERE id = '1de93787-dcc4-42cc-b7fb-135e708b562b';
-- Cable rope isometric sentadilla búlgara low to high corte
UPDATE public.exercises SET name = 'Cable rope isometric sentadilla búlgara low a high corte' WHERE id = '15a173ca-f749-4ec8-8707-94a71bb864b8';
-- Cable rope overhead tricep extensión
UPDATE public.exercises SET name = 'Cable rope sobre la cabeza tricep extensión' WHERE id = 'faf0e1ac-bcf6-441c-9297-3f9be49219a9';
-- Cable rope staggered stance high to low corte
UPDATE public.exercises SET name = 'Cable rope staggered stance high a low corte' WHERE id = '350f8f23-22ab-4a67-b513-822a5d1f5c04';
-- Cable rope staggered stance low to high corte
UPDATE public.exercises SET name = 'Cable rope staggered stance low a high corte' WHERE id = 'd1b91bfe-dcaf-456a-aef7-ab5e8d1e2c6d';
-- Cable rope tall kneeling high to low corte
UPDATE public.exercises SET name = 'Cable rope arrodillado high a low corte' WHERE id = '4dc57964-3a11-4ca1-a3d1-187e9cd07718';
-- Cable rope tall kneeling low to high corte
UPDATE public.exercises SET name = 'Cable rope arrodillado low a high corte' WHERE id = 'c610717b-d702-461a-86a6-f91d09cebee8';
-- Cable rope tall kneeling overhead tricep extensión
UPDATE public.exercises SET name = 'Cable rope arrodillado sobre la cabeza tricep extensión' WHERE id = '9f800f64-d4a4-48ca-8895-2c3471f2200e';
-- Cable rope tall kneeling tricep pushdown
UPDATE public.exercises SET name = 'Cable rope arrodillado tricep pushdown' WHERE id = 'f8e9dcd7-63c4-4e6b-b0f1-ffc29d6e4ce2';
-- Cable seated crunch
UPDATE public.exercises SET name = 'Cable sentado crunch' WHERE id = 'c6027e76-bd08-4a9b-9e90-24f1cf995928';
-- Cable seated jalón a la cara
UPDATE public.exercises SET name = 'Cable sentado jalón a la cara' WHERE id = '90d3a99b-e040-426f-bf90-ee8cdb89bb82';
-- Cable seated tibialis raise
UPDATE public.exercises SET name = 'Cable sentado tibialis raise' WHERE id = 'c6c65d34-d303-4945-a03d-8c0f8fb86c8e';
-- Cable seated una pierna tibialis raise
UPDATE public.exercises SET name = 'Cable sentado una pierna tibialis raise' WHERE id = '09c2b94a-fd45-4417-a387-791023722dbb';
-- Cable standing una pierna hamstring curl
UPDATE public.exercises SET name = 'Cable de pie una pierna hamstring curl' WHERE id = 'e16f0232-0fff-47c4-8023-2676fbcbd6fd';
-- Cable straight bar bicep curl
UPDATE public.exercises SET name = 'Cable straight bar curl de bíceps' WHERE id = '2023725a-1848-4f14-b2d0-320567e811c9';
-- Cable straight bar decline bench skull crusher
UPDATE public.exercises SET name = 'Cable straight bar banco declinado skull crusher' WHERE id = 'c9634bf6-bbcf-470e-9e20-2e7079e9d19a';
-- Cable straight bar high bicep curl
UPDATE public.exercises SET name = 'Cable straight bar high curl de bíceps' WHERE id = 'a2f4542c-d1c6-4831-ae77-59a43150140c';
-- Cable straight bar incline bench skull crusher
UPDATE public.exercises SET name = 'Cable straight bar banco inclinado skull crusher' WHERE id = 'cd265bfc-513c-4592-8ec6-69fd3d822e5b';
-- Cable straight bar incline bench tricep pushdown
UPDATE public.exercises SET name = 'Cable straight bar banco inclinado tricep pushdown' WHERE id = '5f3a485d-2d87-4d0e-9407-9802bf3f35c7';
-- Cable straight bar reverse grip bicep curl
UPDATE public.exercises SET name = 'Cable straight bar inverso grip curl de bíceps' WHERE id = 'fe6bfc8f-d226-492e-b0bf-d0467e204b0b';
-- Cable straight bar reverse grip elevación frontal
UPDATE public.exercises SET name = 'Cable straight bar inverso grip elevación frontal' WHERE id = 'a1403e7b-b1d7-4b22-82bf-6fd200be88cf';
-- Cable straight bar reverse grip tricep pushdown
UPDATE public.exercises SET name = 'Cable straight bar inverso grip tricep pushdown' WHERE id = 'f99686d6-abad-42bf-8de3-a8b6ce477f1f';
-- Cable straight bar seated bicep curl
UPDATE public.exercises SET name = 'Cable straight bar sentado curl de bíceps' WHERE id = '52d82541-df0c-4988-8449-d6ce58c7ec53';
-- Cable straight bar spider curl
UPDATE public.exercises SET name = 'Cable straight bar curl spider' WHERE id = 'c17cefe2-7c3c-428f-8010-91cf24ecc7f3';
-- Cable straight bar tall kneeling tricep pushdown
UPDATE public.exercises SET name = 'Cable straight bar arrodillado tricep pushdown' WHERE id = '2ac97174-bb35-456d-b6ad-02e36dcbe571';
-- Cable supine bicep curl
UPDATE public.exercises SET name = 'Cable supine curl de bíceps' WHERE id = '86c8fa7c-d3d5-4f3b-bcd1-9a2f9cb297d6';
-- Cable tall kneeling jalón a la cara
UPDATE public.exercises SET name = 'Cable arrodillado jalón a la cara' WHERE id = 'c9e439c4-a14a-402c-842d-96f4eb07e03f';
-- Cable tall kneeling jalón through
UPDATE public.exercises SET name = 'Cable arrodillado jalón through' WHERE id = '734daa4f-ace9-459a-82b6-8463fe88ea3c';
-- Cable tall kneeling pallof press
UPDATE public.exercises SET name = 'Cable arrodillado pallof press' WHERE id = 'f290aae1-8b29-4158-967f-0845a23918f6';
-- Cable una pierna standing bent knee hip external rotación
UPDATE public.exercises SET name = 'Cable una pierna de pie rodilla flexionada hip external rotación' WHERE id = '2e0bfc24-d5f6-4c70-8070-1ae968df5ca6';
-- Cable v grip seated floor jalón al pecho
UPDATE public.exercises SET name = 'Cable v grip sentado floor jalón al pecho' WHERE id = 'c196e1f2-3a76-4f8d-bdba-79b761d1b72f';
-- Cable v grip seated low remo
UPDATE public.exercises SET name = 'Cable v grip sentado low remo' WHERE id = '4998d818-c4a3-4bf7-be78-06e8db62f34f';
-- Climbing rope dead hang
UPDATE public.exercises SET name = 'Climbing rope colgado muerto' WHERE id = '3fd5fb10-9f3a-4bfc-a9ad-b97ff2afbaab';
-- Climbing rope hanging l sit flutter kicks
UPDATE public.exercises SET name = 'Climbing rope L-sit colgado con patadas flutter' WHERE id = 'baa97891-0737-4a07-a1c5-3060e4845ba5';
-- Climbing rope hanging toes to rope
UPDATE public.exercises SET name = 'Climbing rope hanging toes a rope' WHERE id = 'e8e03922-a607-493c-b239-23324af2199c';
-- Climbing rope seated l sit dominada
UPDATE public.exercises SET name = 'Climbing rope sentado l sit dominada' WHERE id = '3b12e820-57ea-4a54-be29-fed7ff67e510';
-- Clubbell alterno inside pendulum to gamma cast
UPDATE public.exercises SET name = 'Clubbell alternado péndulo interno a gamma cast' WHERE id = '37feea85-225f-4b4a-b102-358edbb38fe1';
-- Clubbell alterno inside pendulum to inside pullover
UPDATE public.exercises SET name = 'Clubbell alternado péndulo interno a pullover interno' WHERE id = 'b8edc3ac-267b-497e-91a4-e555b82f8d09';
-- Clubbell balanceo to alterno shoulder park sentadilla
UPDATE public.exercises SET name = 'Clubbell balanceo a alternado shoulder park sentadilla' WHERE id = 'f231a638-4e69-4fe8-8f40-81033e122817';
-- Clubbell barbarian alterno forward zancada
UPDATE public.exercises SET name = 'Clubbell bárbaro alternado zancada hacia adelante' WHERE id = 'a81926fe-efff-444a-a71b-3aff4cf9aa9e';
-- Clubbell barbarian forward zancada
UPDATE public.exercises SET name = 'Clubbell bárbaro zancada hacia adelante' WHERE id = 'd027e032-e2d7-4bbc-b21d-7edae3d33374';
-- Clubbell barbarian sentadilla
UPDATE public.exercises SET name = 'Clubbell bárbaro sentadilla' WHERE id = '27791331-020e-412f-bdf8-8d792b766b1c';
-- Clubbell cargada to barbarian sentadilla
UPDATE public.exercises SET name = 'Clubbell cargada a bárbaro sentadilla' WHERE id = '2d2b171e-3169-42d6-bdd8-5fbbb001659a';
-- Clubbell front flag press
UPDATE public.exercises SET name = 'Clubbell front press bandera' WHERE id = 'd254a11c-0cc2-4876-9f97-74a9f0f6bfce';
-- Clubbell half kneeling gamma cast
UPDATE public.exercises SET name = 'Clubbell media rodilla en suelo gamma cast' WHERE id = 'c08c1521-3825-4c8d-9e59-358573463f09';
-- Clubbell half kneeling shield cast
UPDATE public.exercises SET name = 'Clubbell media rodilla en suelo shield cast' WHERE id = '88469c72-b5e0-4617-82c7-7ecc16e47104';
-- Clubbell hammer balanceo
UPDATE public.exercises SET name = 'Clubbell balanceo martillo' WHERE id = '2fab688f-e046-45bc-bb1b-57c494fb0b2e';
-- Clubbell inside circle
UPDATE public.exercises SET name = 'Clubbell círculo interno' WHERE id = '41bf6aca-60ee-4658-bb2d-a30086ec2b48';
-- Clubbell inside circle to outside circle
UPDATE public.exercises SET name = 'Clubbell círculo interno a círculo externo' WHERE id = 'af893a7e-aca1-407c-8acf-b6d45a87dc5b';
-- Clubbell inside circle to shield cast
UPDATE public.exercises SET name = 'Clubbell círculo interno a shield cast' WHERE id = '0c4190fa-11bf-4974-974e-35be80d19e15';
-- Clubbell inside pendulum
UPDATE public.exercises SET name = 'Clubbell péndulo interno' WHERE id = '1f6ecb6b-b699-4881-b2f7-b3811f68c905';
-- Clubbell inside pendulum to inside pullover
UPDATE public.exercises SET name = 'Clubbell péndulo interno a pullover interno' WHERE id = 'c7251553-e6f2-49bb-bb0e-bf92c3fef220';
-- Clubbell inside pendulum to outside pendulum
UPDATE public.exercises SET name = 'Clubbell péndulo interno a péndulo externo' WHERE id = '58841eb6-2d9f-4be1-b9e7-2d215aab6778';
-- Clubbell mill
UPDATE public.exercises SET name = 'Clubbell molino' WHERE id = 'cf342cb7-7865-4e60-be34-040d0eeec8e2';
-- Clubbell order alterno cossack sentadilla
UPDATE public.exercises SET name = 'Clubbell order alternado sentadilla cosaca' WHERE id = '6c2af01d-9fde-4051-b602-57f0807a73f4';
-- Clubbell order alterno curtsy zancada
UPDATE public.exercises SET name = 'Clubbell order alternado zancada reverencia' WHERE id = '6f486950-4457-42e4-8812-900a905951ea';
-- Clubbell order alterno forward zancada
UPDATE public.exercises SET name = 'Clubbell order alternado zancada hacia adelante' WHERE id = 'b971ce88-941e-426f-8b7b-11329fde887a';
-- Clubbell order alterno lateral zancada
UPDATE public.exercises SET name = 'Clubbell order alternado zancada lateral' WHERE id = '99e9adcc-fe5d-4d8e-aa7b-463fbf59f7dd';
-- Clubbell order alterno reverse zancada
UPDATE public.exercises SET name = 'Clubbell order alternado zancada hacia atrás' WHERE id = '45ee4bd7-62b5-4df4-a1ff-97ac6d601e6c';
-- Clubbell order alterno russian subida al cajón
UPDATE public.exercises SET name = 'Clubbell order alternado subida al cajón rusa' WHERE id = '5cd84f61-f0e1-4f13-a1e3-98d764fca72e';
-- Clubbell order alterno subida al cajón
UPDATE public.exercises SET name = 'Clubbell order alternado subida al cajón' WHERE id = '2020d033-4cd6-42c4-bf4a-65eaa580dc13';
-- Clubbell order cossack sentadilla
UPDATE public.exercises SET name = 'Clubbell order sentadilla cosaca' WHERE id = '29db8e2d-d4c6-49bf-9e01-f2236754a75d';
-- Clubbell order curtsy zancada
UPDATE public.exercises SET name = 'Clubbell order zancada reverencia' WHERE id = 'a5ba8002-f415-4833-a805-5f512a5d4da4';
-- Clubbell order cyclist sentadilla
UPDATE public.exercises SET name = 'Clubbell order sentadilla ciclista' WHERE id = '26aba7e0-eae6-4705-892d-befa2c820648';
-- Clubbell order foot elevated cossack sentadilla
UPDATE public.exercises SET name = 'Clubbell order pie elevado sentadilla cosaca' WHERE id = '1f568fa4-7424-4136-a194-4d0a26461c2d';
-- Clubbell order foot elevated knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Clubbell order pie elevado rodilla sobre punta sentadilla búlgara' WHERE id = 'c6e3b154-c3b7-4d37-af07-0a157ec34f23';
-- Clubbell order forward zancada
UPDATE public.exercises SET name = 'Clubbell order zancada hacia adelante' WHERE id = '450a0d5c-e80c-4279-aabd-4dd2e56fbe85';
-- Clubbell order knee over toe sentadilla búlgara
UPDATE public.exercises SET name = 'Clubbell order rodilla sobre punta sentadilla búlgara' WHERE id = 'd008ffa2-74de-4c92-b6eb-2a48f974a651';
-- Clubbell order lateral zancada
UPDATE public.exercises SET name = 'Clubbell order zancada lateral' WHERE id = 'febf83bb-b019-495c-9b05-41be77876c26';
-- Clubbell order low switch cossack sentadilla
UPDATE public.exercises SET name = 'Clubbell order sentadilla cosaca con cambio bajo sentadilla' WHERE id = '8e0d3ea2-0225-43b2-83e1-bde30465ce58';
-- Clubbell order pivot sentadilla búlgara
UPDATE public.exercises SET name = 'Clubbell order pivote sentadilla búlgara' WHERE id = 'adb55b76-a3eb-4add-a92e-0fb358efc426';
-- Clubbell order reverse zancada
UPDATE public.exercises SET name = 'Clubbell order zancada hacia atrás' WHERE id = '36b5705f-4156-41d1-902d-27dedca7a5da';
-- Clubbell order russian subida al cajón
UPDATE public.exercises SET name = 'Clubbell order subida al cajón rusa' WHERE id = '4bb6d430-0aef-4619-a831-4a630d7042ab';
-- Clubbell order walking zancada
UPDATE public.exercises SET name = 'Clubbell order zancada caminando' WHERE id = '609ec160-7737-4cff-8ad2-7a73037217dd';
-- Clubbell outside circle
UPDATE public.exercises SET name = 'Clubbell círculo externo' WHERE id = '32d1a542-c2ab-457e-9b8b-2e7162f07a5f';
-- Clubbell outside pendulum
UPDATE public.exercises SET name = 'Clubbell péndulo externo' WHERE id = '3c4f02e1-539c-4cc0-b106-58c32ae5024c';
-- Clubbell side to side balanceo
UPDATE public.exercises SET name = 'Clubbell side a balanceo lateral' WHERE id = '941f4239-7350-4ecc-9771-0c0013c736d7';
-- Clubbell staggered stance rotational balanceo
UPDATE public.exercises SET name = 'Clubbell staggered stance rotacional balanceo' WHERE id = '83c17089-7db8-4a06-9f83-b8d2aef419df';
-- Clubbell staggered stance rotational cargada
UPDATE public.exercises SET name = 'Clubbell staggered stance rotacional cargada' WHERE id = 'ea6db759-c742-49bc-a0f6-b8f965939e02';
-- Clubbell staggered stance rotational cargada to forward zancada
UPDATE public.exercises SET name = 'Clubbell staggered stance rotacional cargada a zancada hacia adelante' WHERE id = '4c694792-b0a8-4b41-962c-603e49cf8c22';
-- Clubbell tall kneeling gamma cast
UPDATE public.exercises SET name = 'Clubbell arrodillado gamma cast' WHERE id = 'e5720213-377b-4220-95c1-0b78a950f565';
-- Clubbell tall kneeling shield cast
UPDATE public.exercises SET name = 'Clubbell arrodillado shield cast' WHERE id = '6197d42d-0bdb-4d57-bc58-0b41bf074afc';
-- Clubbell torch press
UPDATE public.exercises SET name = 'Clubbell press antorcha' WHERE id = 'bb471942-fbd8-49b6-a2c4-175c88dd8465';
-- Clubbell una pierna standing bent knee gamma cast
UPDATE public.exercises SET name = 'Clubbell una pierna de pie rodilla flexionada gamma cast' WHERE id = '550df0ad-8bcf-4e09-a665-afc55da11698';
-- Clubbell una pierna standing bent knee shield cast
UPDATE public.exercises SET name = 'Clubbell una pierna de pie rodilla flexionada shield cast' WHERE id = '56524e27-84d6-4e94-b50c-459636df6fd9';
-- Discos deslizantes alterno reach flexión
UPDATE public.exercises SET name = 'Discos deslizantes alternado flexión con extensión de brazo' WHERE id = 'f8de5143-2f23-46fe-ba40-1fca0dd09281';
-- Discos deslizantes archer flexión
UPDATE public.exercises SET name = 'Discos deslizantes arquero flexión' WHERE id = '751adb48-6c92-4b7e-8a78-f97a2e254165';
-- Discos deslizantes barra back rack curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra rack trasero zancada reverencia' WHERE id = 'ff2d663e-3bea-4917-ac13-400656385609';
-- Discos deslizantes barra back rack lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra rack trasero zancada lateral' WHERE id = '63a072a0-7902-4ef6-9978-e1d1a1895df9';
-- Discos deslizantes barra back rack reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra rack trasero zancada hacia atrás' WHERE id = '204f4901-b510-43d9-b916-ceb626558f4a';
-- Discos deslizantes barra front rack curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra rack frontal zancada reverencia' WHERE id = '8e6c7436-ea52-4bca-9db1-65a884d594da';
-- Discos deslizantes barra front rack lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra rack frontal zancada lateral' WHERE id = '1b701953-8541-4887-9f5f-db579ede98b5';
-- Discos deslizantes barra front rack reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra rack frontal zancada hacia atrás' WHERE id = '0234a6e4-bd57-4729-90cf-117fc61678e0';
-- Discos deslizantes barra overhead curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra sobre la cabeza zancada reverencia' WHERE id = 'c80ea117-dece-4c8d-9ca5-ec372bfb0a68';
-- Discos deslizantes barra overhead lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra sobre la cabeza zancada lateral' WHERE id = 'd3e60818-0cbe-4087-8693-94f565a7ea33';
-- Discos deslizantes barra overhead reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra sobre la cabeza zancada hacia atrás' WHERE id = '643c93dc-0c00-433e-b7eb-65fdaf12a448';
-- Discos deslizantes barra zercher curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra zercher zancada reverencia' WHERE id = '67192ad7-547c-4712-9682-1c3e48973725';
-- Discos deslizantes barra zercher lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra zercher zancada lateral' WHERE id = '07eda257-4bc6-4194-bff0-42e5dbe1d0ac';
-- Discos deslizantes barra zercher reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes barra zercher zancada hacia atrás' WHERE id = 'bfea5217-18e4-41c9-a6cf-f5906a0eaa4f';
-- Discos deslizantes body saw
UPDATE public.exercises SET name = 'Discos deslizantes sierra del cuerpo' WHERE id = '43911e49-a7e2-4f72-b9ed-70ee908adf3c';
-- Discos deslizantes bulgarian bag back rack curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes bulgarian bag rack trasero zancada reverencia' WHERE id = 'f338c52b-2370-4b29-987e-b4b8f53b96c9';
-- Discos deslizantes bulgarian bag back rack lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes bulgarian bag rack trasero zancada lateral' WHERE id = '710a0e84-daac-4384-930f-df5188d7f2fd';
-- Discos deslizantes bulgarian bag back rack reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes bulgarian bag rack trasero zancada hacia atrás' WHERE id = '5fcc3394-6380-440b-88b8-46287660d92c';
-- Discos deslizantes chest apertura
UPDATE public.exercises SET name = 'Discos deslizantes apertura de pecho' WHERE id = '0a5d86ab-eecc-43d8-873d-68c6065d8f7e';
-- Discos deslizantes clubbell order curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes clubbell order zancada reverencia' WHERE id = 'a524613a-a381-4715-a449-1b96345a3bd5';
-- Discos deslizantes clubbell order lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes clubbell order zancada lateral' WHERE id = 'd92c2298-61e2-46d4-9309-aca659c9dfb3';
-- Discos deslizantes clubbell order reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes clubbell order zancada hacia atrás' WHERE id = '5259f116-1256-4ab3-8726-9a4205089a78';
-- Discos deslizantes curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes zancada reverencia' WHERE id = '018a3fe2-f5b2-470e-b6f2-0fdca9a5ceaf';
-- Discos deslizantes double clubbell order curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble clubbell order zancada reverencia' WHERE id = '4709ee9d-70eb-4740-9cef-08074f252659';
-- Discos deslizantes double clubbell order lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble clubbell order zancada lateral' WHERE id = 'f8ccf6a3-aa06-40a8-a7bc-853f10d53d00';
-- Discos deslizantes double clubbell order reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble clubbell order zancada hacia atrás' WHERE id = '7ce385a9-ed40-47a9-b0ba-bb10b2ea8944';
-- Discos deslizantes double kettlebell bottoms up front rack curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell bottoms up rack frontal zancada reverencia' WHERE id = 'f090cd09-02e0-4bb6-be48-66ccb188263d';
-- Discos deslizantes double kettlebell bottoms up front rack lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell bottoms up rack frontal zancada lateral' WHERE id = 'b2de0ecf-58d8-40b2-9275-975e8e196067';
-- Discos deslizantes double kettlebell bottoms up front rack reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell bottoms up rack frontal zancada hacia atrás' WHERE id = '35ac0d9e-daf9-4aab-b25e-da9e015af218';
-- Discos deslizantes double kettlebell bottoms up overhead curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell bottoms up sobre la cabeza zancada reverencia' WHERE id = '00201704-4d13-4e74-8e3f-d815f67d56a2';
-- Discos deslizantes double kettlebell bottoms up overhead lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell bottoms up sobre la cabeza zancada lateral' WHERE id = 'ca6d47bf-cb1a-4167-bace-2ab5d6d1cce7';
-- Discos deslizantes double kettlebell bottoms up overhead reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell bottoms up sobre la cabeza zancada hacia atrás' WHERE id = 'cf2b7c5d-2aab-44d7-8551-f28b21c08197';
-- Discos deslizantes double kettlebell front rack curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell rack frontal zancada reverencia' WHERE id = 'f55c4965-d336-4235-bd62-4ca1f9a8a88a';
-- Discos deslizantes double kettlebell front rack lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell rack frontal zancada lateral' WHERE id = '3182b32d-c0a0-481d-b3bc-8e5ff0180867';
-- Discos deslizantes double kettlebell front rack reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell rack frontal zancada hacia atrás' WHERE id = '56739a95-b4ed-4a87-9d5c-13b04086a5d9';
-- Discos deslizantes double kettlebell overhead curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell sobre la cabeza zancada reverencia' WHERE id = '7598ff4b-dc4b-4b1d-9877-d506775f48a2';
-- Discos deslizantes double kettlebell overhead lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell sobre la cabeza zancada lateral' WHERE id = 'a838dfba-d2fa-43d5-9327-039eb3bf7d4b';
-- Discos deslizantes double kettlebell overhead reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell sobre la cabeza zancada hacia atrás' WHERE id = 'd524d688-e690-46a9-8ff5-75d614b235f8';
-- Discos deslizantes double kettlebell suitcase curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell maletín zancada reverencia' WHERE id = '4787417f-cf1d-4257-9e07-5a1c75867317';
-- Discos deslizantes double kettlebell suitcase lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell maletín zancada lateral' WHERE id = '29ad26cb-1a50-44c0-99f4-e9dffefd97ae';
-- Discos deslizantes double kettlebell suitcase reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes doble kettlebell maletín zancada hacia atrás' WHERE id = '32d5f2ba-f165-421f-9060-b513612c3de0';
-- Discos deslizantes eccentric hamstring curl
UPDATE public.exercises SET name = 'Discos deslizantes excéntrico hamstring curl' WHERE id = 'e7af7901-e563-4dc8-94c0-20061d329786';
-- Discos deslizantes kettlebell goblet curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes kettlebell goblet zancada reverencia' WHERE id = '29b8bab8-297e-4768-b411-69d685968d27';
-- Discos deslizantes kettlebell goblet lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes kettlebell goblet zancada lateral' WHERE id = 'c41df15c-5e77-418e-9f43-e4ea4db52cfe';
-- Discos deslizantes kettlebell goblet reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes kettlebell goblet zancada hacia atrás' WHERE id = '5536a9e3-5d93-4252-a997-5c1f1f6ac020';
-- Discos deslizantes kettlebell horn grip curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes kettlebell horn grip zancada reverencia' WHERE id = '266ccae6-7cc2-46ff-8397-5fa47e8d8360';
-- Discos deslizantes kettlebell horn grip lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes kettlebell horn grip zancada lateral' WHERE id = '25b062b7-0f4e-4f38-9286-1c99159f93fe';
-- Discos deslizantes kettlebell horn grip reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes kettlebell horn grip zancada hacia atrás' WHERE id = 'fb43d6e7-5901-4eed-8f72-2ed575e93bad';
-- Discos deslizantes kneeling alterno reach flexión
UPDATE public.exercises SET name = 'Discos deslizantes arrodillado alternado flexión con extensión de brazo' WHERE id = '921972dc-72aa-4de8-8b96-e14768194790';
-- Discos deslizantes kneeling chest apertura
UPDATE public.exercises SET name = 'Discos deslizantes arrodillado apertura de pecho' WHERE id = '52c05eb4-6ffa-4495-81b8-4d648544b199';
-- Discos deslizantes kneeling reach flexión
UPDATE public.exercises SET name = 'Discos deslizantes arrodillado flexión con extensión de brazo' WHERE id = 'efcfae29-18d1-4570-80c0-7b0974d69678';
-- Discos deslizantes kneeling roll-out
UPDATE public.exercises SET name = 'Discos deslizantes arrodillado roll-out' WHERE id = 'a799312f-9d86-431c-9c0c-54160e473099';
-- Discos deslizantes landmine goblet curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes landmine goblet zancada reverencia' WHERE id = '70c41122-dbdc-400b-a70d-87a51770ccce';
-- Discos deslizantes landmine goblet lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes landmine goblet zancada lateral' WHERE id = '3bf9bf84-bb09-4cef-9bdd-6643614e5053';
-- Discos deslizantes landmine goblet reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes landmine goblet zancada hacia atrás' WHERE id = 'baeb8279-c785-42f4-9b37-0b62b13c137e';
-- Discos deslizantes landmine low hold lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes landmine low hold zancada lateral' WHERE id = '1e16a90c-8407-4a2d-9f52-30e97ed579da';
-- Discos deslizantes landmine shoulder contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes landmine shoulder contralateral zancada hacia atrás' WHERE id = 'a8f25f79-94c7-4e2b-bc1f-70986fe8266c';
-- Discos deslizantes lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes zancada lateral' WHERE id = '36f40b48-7898-469d-a2bf-4ea436501c19';
-- Discos deslizantes macebell order curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes macebell order zancada reverencia' WHERE id = '3a537665-a7bd-46d1-89e7-5be598eeed60';
-- Discos deslizantes macebell order lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes macebell order zancada lateral' WHERE id = 'cdc33b86-2e54-4675-9dc9-bb4930f359bb';
-- Discos deslizantes macebell order reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes macebell order zancada hacia atrás' WHERE id = '8adaee8c-e576-4605-82f0-ee1576aa1ecd';
-- Discos deslizantes mancuerna goblet curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna goblet zancada reverencia' WHERE id = '853aa8a0-f322-454e-b031-cc8d12b460f7';
-- Discos deslizantes mancuerna goblet lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna goblet zancada lateral' WHERE id = 'a5cf9220-2775-4a2c-8e3f-d8b97c12305f';
-- Discos deslizantes mancuerna goblet reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna goblet zancada hacia atrás' WHERE id = 'a0d7cd60-6538-4029-a209-5ba10979d5fc';
-- Discos deslizantes mancuerna una mano front rack contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano rack frontal contralateral zancada reverencia' WHERE id = '0041329b-b08f-41d6-ae6a-5b4e09932d20';
-- Discos deslizantes mancuerna una mano front rack contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano rack frontal contralateral zancada lateral' WHERE id = 'c62e8fe5-0dfa-4f5f-8d7d-e64241b27a44';
-- Discos deslizantes mancuerna una mano front rack contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano rack frontal contralateral zancada hacia atrás' WHERE id = 'aac1a725-6115-4b94-9916-38d5dd82d219';
-- Discos deslizantes mancuerna una mano front rack ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano rack frontal ipsilateral zancada reverencia' WHERE id = 'b062f6ad-8075-4a09-807b-1fa8d21dbdd8';
-- Discos deslizantes mancuerna una mano front rack ipsilateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano rack frontal ipsilateral zancada lateral' WHERE id = '95fa3b6b-7fa3-44c3-9fe5-3973db4e6c7a';
-- Discos deslizantes mancuerna una mano front rack ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano rack frontal ipsilateral zancada hacia atrás' WHERE id = 'f920e0c6-6f51-4d4c-a343-2f832744a5fd';
-- Discos deslizantes mancuerna una mano low hold contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano low hold contralateral zancada lateral' WHERE id = 'e47e56b4-f0a4-46dc-9772-10b6c64c6016';
-- Discos deslizantes mancuerna una mano overhead contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano sobre la cabeza contralateral zancada reverencia' WHERE id = 'c020c350-c7f8-4df6-806b-89a1c24f5bc2';
-- Discos deslizantes mancuerna una mano overhead contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano sobre la cabeza contralateral zancada lateral' WHERE id = '8f376819-7d70-427e-96ee-2489e7a1f140';
-- Discos deslizantes mancuerna una mano overhead contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano sobre la cabeza contralateral zancada hacia atrás' WHERE id = '55c7bd19-c9b4-41ce-a9f3-04813bc5e317';
-- Discos deslizantes mancuerna una mano overhead ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano sobre la cabeza ipsilateral zancada reverencia' WHERE id = '3013a904-37d5-4679-a5ab-a72663327d22';
-- Discos deslizantes mancuerna una mano overhead ipsilateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano sobre la cabeza ipsilateral zancada lateral' WHERE id = 'bc5ab7cc-1f8e-4845-8b95-79194311e0e3';
-- Discos deslizantes mancuerna una mano overhead ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano sobre la cabeza ipsilateral zancada hacia atrás' WHERE id = '3ae01144-dd09-4a8e-b36c-771cd75943a0';
-- Discos deslizantes mancuerna una mano suitcase contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano maletín contralateral zancada reverencia' WHERE id = 'a52ef43b-4c1d-4911-86de-6abcbb822fff';
-- Discos deslizantes mancuerna una mano suitcase contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano maletín contralateral zancada hacia atrás' WHERE id = 'a483af08-db69-49e5-96eb-592b72e4d190';
-- Discos deslizantes mancuerna una mano suitcase ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano maletín ipsilateral zancada reverencia' WHERE id = 'dd2606bc-1352-4f44-8ba3-902a3cc86764';
-- Discos deslizantes mancuerna una mano suitcase ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuerna una mano maletín ipsilateral zancada hacia atrás' WHERE id = '338fff5a-4098-4e2e-b2fe-1658a7406448';
-- Discos deslizantes mancuernas front rack curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas rack frontal zancada reverencia' WHERE id = '10093c10-c84f-453f-8ca3-cd72474da54f';
-- Discos deslizantes mancuernas front rack lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas rack frontal zancada lateral' WHERE id = '7871a64e-2134-4c22-8b1d-7414ecc33b0d';
-- Discos deslizantes mancuernas front rack reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas rack frontal zancada hacia atrás' WHERE id = '7041241b-f805-447b-80cc-e4014d4b74b6';
-- Discos deslizantes mancuernas overhead curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas sobre la cabeza zancada reverencia' WHERE id = '37d16485-7aac-4c57-a7cd-ba33c71e7b70';
-- Discos deslizantes mancuernas overhead lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas sobre la cabeza zancada lateral' WHERE id = 'a8803129-8f21-46aa-ac9b-90f1a6ee7307';
-- Discos deslizantes mancuernas overhead reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas sobre la cabeza zancada hacia atrás' WHERE id = 'd11053e3-b4e5-4366-9e52-9c0dbc22b2b8';
-- Discos deslizantes mancuernas suitcase curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas maletín zancada reverencia' WHERE id = 'cc426595-723b-45b0-9975-ace23384726b';
-- Discos deslizantes mancuernas suitcase lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas maletín zancada lateral' WHERE id = 'e7ea6d61-f0ff-4787-95ea-95300865fa43';
-- Discos deslizantes mancuernas suitcase reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes mancuernas maletín zancada hacia atrás' WHERE id = '7b9be2b1-d9e4-4ae8-81d5-f5e3ad9c5ad6';
-- Discos deslizantes plate overhead curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes disco sobre la cabeza zancada reverencia' WHERE id = 'ec9fbf85-4fa3-4d10-95a6-44b1a26c3061';
-- Discos deslizantes plate overhead lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes disco sobre la cabeza zancada lateral' WHERE id = '930bccf5-247b-484f-af1b-8ebcc22da572';
-- Discos deslizantes plate overhead reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes disco sobre la cabeza zancada hacia atrás' WHERE id = 'fa2682ce-4742-487c-b11e-64b18916065c';
-- Discos deslizantes reach flexión
UPDATE public.exercises SET name = 'Discos deslizantes flexión con extensión de brazo' WHERE id = '8150164f-55d1-475f-935f-3d23e5e75d8a';
-- Discos deslizantes reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes zancada hacia atrás' WHERE id = 'c91c6686-a5a2-4e16-a252-b85e367f711e';
-- Discos deslizantes sandbag back rack curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes sandbag rack trasero zancada reverencia' WHERE id = 'e75ad820-c9e6-4f14-b1a9-3c0d9bfc8ab0';
-- Discos deslizantes sandbag back rack lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes sandbag rack trasero zancada lateral' WHERE id = '8d629204-c139-40a0-b8a4-b5ddac87e7e2';
-- Discos deslizantes sandbag back rack reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes sandbag rack trasero zancada hacia atrás' WHERE id = '1d1a6419-08c0-49e9-b83c-7d0612a14f4b';
-- Discos deslizantes sandbag front rack curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes sandbag rack frontal zancada reverencia' WHERE id = '5c8d4f47-c349-4173-abea-ce4252c82cf7';
-- Discos deslizantes sandbag front rack lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes sandbag rack frontal zancada lateral' WHERE id = 'f39174fd-0d5b-4927-a1aa-028d1ef66d33';
-- Discos deslizantes sandbag front rack reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes sandbag rack frontal zancada hacia atrás' WHERE id = '9da363eb-2bbc-42e6-b6c8-b6a01ab174db';
-- Discos deslizantes standing roll-out
UPDATE public.exercises SET name = 'Discos deslizantes de pie roll-out' WHERE id = 'a80965f1-fa73-4bdb-82be-08d78b4568fe';
-- Discos deslizantes suspensión curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes suspensión zancada reverencia' WHERE id = '25837ef2-024d-49b0-93e8-e29f1ba668b0';
-- Discos deslizantes suspensión lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes suspensión zancada lateral' WHERE id = 'eea900e2-96e1-4380-ae6b-db237f064b97';
-- Discos deslizantes suspensión reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes suspensión zancada hacia atrás' WHERE id = 'a9344300-8011-4bea-b10a-3672f03f8333';
-- Discos deslizantes una mano clubbell order contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano clubbell order contralateral zancada reverencia' WHERE id = '2a126655-2d25-4813-9b3e-1c21eb044ad0';
-- Discos deslizantes una mano clubbell order contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano clubbell order contralateral zancada lateral' WHERE id = '91c6ed14-178a-4c64-b875-1620e7188586';
-- Discos deslizantes una mano clubbell order contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano clubbell order contralateral zancada hacia atrás' WHERE id = 'b175052c-966e-4042-a5db-7d472294734f';
-- Discos deslizantes una mano clubbell order ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano clubbell order ipsilateral zancada reverencia' WHERE id = '70f73b39-9b3a-4f32-b46d-7e4b123748bf';
-- Discos deslizantes una mano clubbell order ipsilateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano clubbell order ipsilateral zancada lateral' WHERE id = 'ad5293f2-36f7-4a26-b41f-6a46d657de04';
-- Discos deslizantes una mano clubbell order ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano clubbell order ipsilateral zancada hacia atrás' WHERE id = '211b363e-6936-4ef1-949c-58674c7e9d58';
-- Discos deslizantes una mano kettlebell bottoms up front rack contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up rack frontal contralateral zancada reverencia' WHERE id = '5784c2cf-18d8-46f0-9c32-646364dfe58c';
-- Discos deslizantes una mano kettlebell bottoms up front rack contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up rack frontal contralateral zancada lateral' WHERE id = '3251626c-9df2-4e40-ac5d-3af6a1957a23';
-- Discos deslizantes una mano kettlebell bottoms up front rack contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up rack frontal contralateral zancada hacia atrás' WHERE id = '8afdb427-866e-4316-a398-6d50185c47f9';
-- Discos deslizantes una mano kettlebell bottoms up front rack ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up rack frontal ipsilateral zancada reverencia' WHERE id = 'c7186d11-ff43-4108-b7de-1fac0698385e';
-- Discos deslizantes una mano kettlebell bottoms up front rack ipsilateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up rack frontal ipsilateral zancada lateral' WHERE id = '51ffed47-191b-435b-aa59-67b2817e1896';
-- Discos deslizantes una mano kettlebell bottoms up front rack ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up rack frontal ipsilateral zancada hacia atrás' WHERE id = '54330259-5904-412e-bf49-424460f70a20';
-- Discos deslizantes una mano kettlebell bottoms up overhead contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up sobre la cabeza contralateral zancada reverencia' WHERE id = '9eec0664-e2a9-4856-95cb-3dfbeb25806c';
-- Discos deslizantes una mano kettlebell bottoms up overhead contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up sobre la cabeza contralateral zancada lateral' WHERE id = 'c657841a-2fb7-43ec-9590-f9ba0e903f3f';
-- Discos deslizantes una mano kettlebell bottoms up overhead contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up sobre la cabeza contralateral zancada hacia atrás' WHERE id = 'e6e25602-7ada-4346-9b9a-2bef633a3dc2';
-- Discos deslizantes una mano kettlebell bottoms up overhead ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up sobre la cabeza ipsilateral zancada reverencia' WHERE id = 'a17f2de5-fd35-4936-8335-ed935096be15';
-- Discos deslizantes una mano kettlebell bottoms up overhead ipsilateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up sobre la cabeza ipsilateral zancada lateral' WHERE id = '85ed5a29-614b-4e62-bc1a-9e75da68fa69';
-- Discos deslizantes una mano kettlebell bottoms up overhead ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell bottoms up sobre la cabeza ipsilateral zancada hacia atrás' WHERE id = '0df7b873-4132-464a-b693-9f5c483c46d8';
-- Discos deslizantes una mano kettlebell front rack contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell rack frontal contralateral zancada reverencia' WHERE id = 'bffb8a04-6762-4013-a1a7-32546ca1ca16';
-- Discos deslizantes una mano kettlebell front rack contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell rack frontal contralateral zancada lateral' WHERE id = '8dd10a52-9801-4440-8a46-caba3bca2d06';
-- Discos deslizantes una mano kettlebell front rack contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell rack frontal contralateral zancada hacia atrás' WHERE id = '2f140768-1f1c-4799-bdba-115e4ae45098';
-- Discos deslizantes una mano kettlebell front rack ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell rack frontal ipsilateral zancada reverencia' WHERE id = '8fe3a85d-b270-474a-8aa5-fa2dd69758ac';
-- Discos deslizantes una mano kettlebell front rack ipsilateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell rack frontal ipsilateral zancada lateral' WHERE id = '2d790d84-828b-473f-8ac5-f465c8c5d9b3';
-- Discos deslizantes una mano kettlebell front rack ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell rack frontal ipsilateral zancada hacia atrás' WHERE id = '31bfe2b8-3ec2-4383-8700-8549720c4f53';
-- Discos deslizantes una mano kettlebell low hold contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell low hold contralateral zancada lateral' WHERE id = '1f9e9eca-9f56-4f57-addd-66e020216763';
-- Discos deslizantes una mano kettlebell overhead contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell sobre la cabeza contralateral zancada reverencia' WHERE id = '8023badf-090d-4fc2-8905-43e3b402079d';
-- Discos deslizantes una mano kettlebell overhead contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell sobre la cabeza contralateral zancada lateral' WHERE id = '7e0a750c-d55c-4c60-84e1-2945c3d74971';
-- Discos deslizantes una mano kettlebell overhead contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell sobre la cabeza contralateral zancada hacia atrás' WHERE id = '31527654-21da-4743-9a69-ee4c3c8d1d4a';
-- Discos deslizantes una mano kettlebell overhead ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell sobre la cabeza ipsilateral zancada reverencia' WHERE id = 'c203a691-c8c1-4c23-9cef-61900354213f';
-- Discos deslizantes una mano kettlebell overhead ipsilateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell sobre la cabeza ipsilateral zancada lateral' WHERE id = 'b8f7e12d-7456-4058-b0a8-20721fde6cc8';
-- Discos deslizantes una mano kettlebell overhead ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell sobre la cabeza ipsilateral zancada hacia atrás' WHERE id = 'ad466c30-4c42-4b14-bce3-e9dfc5e20a42';
-- Discos deslizantes una mano kettlebell suitcase contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell maletín contralateral zancada reverencia' WHERE id = 'becf63a8-f7fb-41f1-a1cb-dcefcb575680';
-- Discos deslizantes una mano kettlebell suitcase contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell maletín contralateral zancada hacia atrás' WHERE id = '42f8f451-9adf-418e-9132-55d771cf0d52';
-- Discos deslizantes una mano kettlebell suitcase ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell maletín ipsilateral zancada reverencia' WHERE id = '02990cb5-df42-49ba-966f-8a514058948d';
-- Discos deslizantes una mano kettlebell suitcase ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano kettlebell maletín ipsilateral zancada hacia atrás' WHERE id = 'a61bde29-a07e-410c-a3ee-1dec9ec025eb';
-- Discos deslizantes una mano landmine front rack contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano landmine rack frontal contralateral zancada hacia atrás' WHERE id = 'cd530efb-66fa-4b0a-b268-bea004b1a904';
-- Discos deslizantes una mano landmine front rack ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano landmine rack frontal ipsilateral zancada hacia atrás' WHERE id = '342383bd-d3a8-4066-b566-98184a5ee321';
-- Discos deslizantes una mano landmine overhead contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano landmine sobre la cabeza contralateral zancada hacia atrás' WHERE id = '4e23e512-ac59-465e-a5b4-633477562e27';
-- Discos deslizantes una mano landmine overhead ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano landmine sobre la cabeza ipsilateral zancada hacia atrás' WHERE id = 'e724af69-404e-4d7d-9f03-2e2c222210d7';
-- Discos deslizantes una mano landmine suitcase contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano landmine maletín contralateral zancada hacia atrás' WHERE id = 'af348f28-3c5f-41eb-8c14-5833cf69e35e';
-- Discos deslizantes una mano landmine suitcase ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano landmine maletín ipsilateral zancada hacia atrás' WHERE id = '123897b3-5828-4ffb-95c0-b6f58f2d36fa';
-- Discos deslizantes una mano macebell order contralateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano macebell order contralateral zancada reverencia' WHERE id = 'cc35dbc7-f3ea-4ff3-86f0-e6c152d435e8';
-- Discos deslizantes una mano macebell order contralateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano macebell order contralateral zancada lateral' WHERE id = 'aa0e4e93-acce-48ba-bca5-d27fe3caea5b';
-- Discos deslizantes una mano macebell order contralateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano macebell order contralateral zancada hacia atrás' WHERE id = 'ebf11b35-e1cb-4879-9521-d9b3a707b794';
-- Discos deslizantes una mano macebell order ipsilateral curtsy zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano macebell order ipsilateral zancada reverencia' WHERE id = 'ee6049ff-98ee-4cde-918f-a1d70520ec61';
-- Discos deslizantes una mano macebell order ipsilateral lateral zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano macebell order ipsilateral zancada lateral' WHERE id = '2d6ec542-b39d-470f-8319-2b8dd2e38cec';
-- Discos deslizantes una mano macebell order ipsilateral reverse zancada
UPDATE public.exercises SET name = 'Discos deslizantes una mano macebell order ipsilateral zancada hacia atrás' WHERE id = '2e7f592e-8963-4292-afa2-17e956a36233';
-- Discos deslizantes una pierna eccentric hamstring curl
UPDATE public.exercises SET name = 'Discos deslizantes una pierna excéntrico hamstring curl' WHERE id = '2bab410b-347d-46f4-8984-86ea589f252a';
-- Double cable bayesian curl
UPDATE public.exercises SET name = 'Doble cable bayesian curl' WHERE id = 'b0c888aa-00bb-4814-9f55-44c5873a62cc';
-- Double cable chest apertura
UPDATE public.exercises SET name = 'Doble cable apertura de pecho' WHERE id = 'a7dca315-2c33-4b40-b8eb-df001905d75b';
-- Double cable decline bench chest apertura
UPDATE public.exercises SET name = 'Doble cable banco declinado apertura de pecho' WHERE id = '197a2ec7-51fa-4cc5-8d10-f1b73a8c25ce';
-- Double cable high to low chest apertura
UPDATE public.exercises SET name = 'Doble cable high a low apertura de pecho' WHERE id = '7f35325e-41c8-4e7f-9ae6-33099ec75360';
-- Double cable incline bench chest apertura
UPDATE public.exercises SET name = 'Doble cable banco inclinado apertura de pecho' WHERE id = 'e54ff082-4757-4be8-aacd-174a227550f5';
-- Double cable low to high chest apertura
UPDATE public.exercises SET name = 'Doble cable low a high apertura de pecho' WHERE id = 'a2dd87e2-bb1e-4020-bfa6-ba9d73485a61';
-- Double cable seated chest apertura
UPDATE public.exercises SET name = 'Doble cable sentado apertura de pecho' WHERE id = '3f21e051-46fe-4b45-8902-635347a67d94';
-- Double clubbell asynchronous mill
UPDATE public.exercises SET name = 'Doble clubbell asynchronous molino' WHERE id = '06db1b98-6c1f-47e6-827e-04c437c1ddc2';
-- Double clubbell barbarian sentadilla
UPDATE public.exercises SET name = 'Doble clubbell bárbaro sentadilla' WHERE id = '3f55773f-888d-48d8-96fa-f2326845e341';
-- Double clubbell cargada
UPDATE public.exercises SET name = 'Doble clubbell cargada' WHERE id = '283eb952-925c-4c2e-bcc0-0a61e77ab870';
-- Double clubbell cargada to shoulder park sentadilla
UPDATE public.exercises SET name = 'Doble clubbell cargada a shoulder park sentadilla' WHERE id = 'c157eca7-e005-450e-82ef-2b763f296680';
-- Double clubbell front flag press
UPDATE public.exercises SET name = 'Doble clubbell front press bandera' WHERE id = '062d387e-b9f9-41bf-aa15-9b6dbeb70e1b';
-- Double clubbell half kneeling iron cross
UPDATE public.exercises SET name = 'Doble clubbell media rodilla en suelo iron cross' WHERE id = '153ccbda-c4b1-42d1-9af3-83553636224c';
-- Double clubbell hammer balanceo
UPDATE public.exercises SET name = 'Doble clubbell balanceo martillo' WHERE id = 'd4c2cdd5-a1e9-4813-a3ac-2e524ea227cd';

COMMIT;
