-- Clasificación de ejercicios por measurement_type.
-- Generado por scripts/classify-exercise-measurement.mjs
-- Generado: 2026-06-10T19:41:41.601Z
-- Total cambios: 982
--   → time:        78
--   → distance:    5
--   → reps_weight: 899
--
-- Pegá este script completo en el SQL Editor de Supabase.
-- Va dentro de una transacción: si falla un UPDATE, revierte todo.

BEGIN;

-- Alternado doble clubbell círculo externo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '331d4985-355b-4078-b0bb-3b9ab9dd67f4';
-- Alternado doble clubbell círculo interno (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '683edf4b-b68d-4be1-97c0-2970798ac435';
-- Alternado doble clubbell front press bandera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7b9f1db0-4ed2-480f-9ace-fda1891b9a2d';
-- Alternado doble clubbell press antorcha (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '70c9a5c1-1809-440c-85ef-f8ed3436375e';
-- Alternado doble clubbell pullover (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7b02aabc-7a8a-47b4-b633-4678cc3b2fa5';
-- Alternado doble clubbell shield cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '90252639-ccdb-4ce8-a675-030cf0e4d88a';
-- Alternado doble clubbell side press bandera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bcded363-76c2-4118-b657-86fbaa9869f6';
-- Alternado doble kettlebell arrodillado curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '200917c7-7c4b-4b97-9d58-ac987ab07d58';
-- Alternado doble kettlebell arrodillado press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7859d8c9-22de-49c5-9d2c-2eb66c33890a';
-- Alternado doble kettlebell banco inclinado curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8dc9a0d8-20d3-43e8-84e9-0f0d67473304';
-- Alternado doble kettlebell banco inclinado remo en banco prono (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '55132e0a-9b9b-4ba6-9756-36ebd76c53f6';
-- Alternado doble kettlebell bottoms up arrodillado press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '03114acb-b4ed-477e-8194-ab6603fdca56';
-- Alternado doble kettlebell bottoms up ciclista thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7f58b3a2-3f9e-4653-8fda-3a1a552a6b17';
-- Alternado doble kettlebell bottoms up media rodilla en suelo press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f46ecf00-4129-438e-a832-116788cce8a0';
-- Alternado doble kettlebell bottoms up press banca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'feb4ce6a-55a7-45c2-bc50-77571545f0a3';
-- Alternado doble kettlebell bottoms up press banca declinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '27112756-318a-456d-89f0-0951b690ef6b';
-- Alternado doble kettlebell bottoms up press banca inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4c9f5876-2f05-4f56-be9f-61edb4a460ec';
-- Alternado doble kettlebell bottoms up press de suelo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bd807a88-9a51-4b83-971d-549dded476d2';
-- Alternado doble kettlebell bottoms up press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9d09ed5e-735c-46d4-a6fa-753a74d46f8c';
-- Alternado doble kettlebell bottoms up push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '329ea34c-a1f2-49bb-ae26-3f1de66f63a6';
-- Alternado doble kettlebell bottoms up push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fcb76eb6-c9ae-4c74-bfac-ba5cc77e5586';
-- Alternado doble kettlebell bottoms up sentado press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '07a2a1a0-8a44-41bd-8d28-c49fc6f760b0';
-- Alternado doble kettlebell bottoms up sots press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0758258c-b8b2-4ea4-8e2b-72a1bdf8ff55';
-- Alternado doble kettlebell bottoms up thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f7da1a5b-042a-4c14-8a01-1a143d5907dc';
-- Alternado doble kettlebell bottoms up z press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ba4a109d-0510-4a98-b5dd-016c6eb56579';
-- Alternado doble kettlebell ciclista thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c439b90f-da59-490d-922e-8721a591bd36';
-- Alternado doble kettlebell curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5a032d82-fdde-440d-a432-5a426f290bce';
-- Alternado doble kettlebell curl spider (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '12d7f863-0e42-48c0-9397-49f41b15f6d2';
-- Alternado doble kettlebell media rodilla en suelo press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '12e29821-141c-4877-8852-522dbdfe4992';
-- Alternado doble kettlebell press banca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8df3c8a5-1c8a-4b39-8496-c878e79ac2d2';
-- Alternado doble kettlebell press banca declinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2861d182-92e2-4686-af08-85b6aa994021';
-- Alternado doble kettlebell press banca inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '910661e6-952d-4a0c-b561-1081583ca2ea';
-- Alternado doble kettlebell press de suelo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd8f497dd-20b7-4ec9-b0e9-76b4c25f287a';
-- Alternado doble kettlebell press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '01e35c0c-dfe2-4409-bc2a-fb70d7d1ffe6';
-- Alternado doble kettlebell press militar rotacional (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2f29da14-3293-42f7-aaf2-9287702fe2f1';
-- Alternado doble kettlebell push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c0f635e0-8035-42a6-abde-0bc9db7bbd54';
-- Alternado doble kettlebell push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4e43fce2-7901-42fe-8f05-403089d2b5b1';
-- Alternado doble kettlebell remo en banco prono (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '87a98fc8-aab8-4094-939d-9927292bf6b3';
-- Alternado doble kettlebell remo inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c122d5eb-a86c-40df-8aef-999a8b266af6';
-- Alternado doble kettlebell sentado curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '90658e34-ddb4-408c-a498-69fea11b17aa';
-- Alternado doble kettlebell sentado press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '04d2813c-e4d7-4ceb-b261-39332e4f1c8e';
-- Alternado doble kettlebell sots press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '66ea36a8-f3e9-457f-b2a3-9baac0acc8c6';
-- Alternado doble kettlebell thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3cd54829-7eaa-4c13-b52d-b46598abd45a';
-- Alternado doble kettlebell z press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0ee27548-57a4-4467-b58e-53c72a06f4e3';
-- Alternado mancuerna una mano arranque colgante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fabf4648-6c1c-4695-b210-95fd768540f6';
-- Alternado mancuerna una mano arranque de fuerza (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6d82878d-a16d-4b96-9502-75efa7bd6d76';
-- Alternado mancuerna una mano cargada colgante de fuerza (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a5a5862f-3e88-480c-82b2-3b7c2323b962';
-- Alternado mancuerna una mano devil press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '89dc408e-4f38-49db-9465-4108c86a90c9';
-- Alternado mancuerna una mano low hold alternado zancada lateral (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '838b82c2-fcfc-42b7-87e1-3d85892b57ad';
-- Alternado mancuerna una mano pies elevados plancha jalón through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bd4e4250-43e3-41a9-a18e-00e5a6f7c090';
-- Alternado mancuerna una mano plancha jalón through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '180b30db-bbc7-4e2e-927c-5d4b5a4967aa';
-- Alternado mancuerna una mano remo Pendlay (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cd2799a3-9b6a-4347-9561-abb33fe107e3';
-- Alternado mancuerna una mano sentadilla arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6f5c3d67-3ff7-4074-a2f2-26174e9fdd3c';
-- Alternado mancuernas arrodillado press Arnold (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8107753d-b0c9-46df-91be-85a5e4d53e1d';
-- Alternado mancuernas arrodillado press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1367361b-6c18-4e2c-af73-18ab3d60978e';
-- Alternado mancuernas banco inclinado curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7cc32648-faff-4e43-8c3b-51b8b159159f';
-- Alternado mancuernas banco inclinado curl martillo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '09b799c5-4307-43d6-928b-292e0969375b';
-- Alternado mancuernas banco inclinado curl Zottman (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0861a5d0-801c-46cd-bae6-e8e5832b250c';
-- Alternado mancuernas banco inclinado prone curl martillo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5489e179-15ec-4dc2-8094-bf1b775d5abd';
-- Alternado mancuernas banco inclinado remo en banco prono (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '90918619-641b-4f12-a8c1-214e25350907';
-- Alternado mancuernas ciclista thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ffa1b942-6d4a-4477-857d-507fff0fb65e';
-- Alternado mancuernas curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cf4f9584-21d8-423c-8037-ff174c531fe9';
-- Alternado mancuernas curl martillo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '08124db7-c3d5-4d12-8042-ba25ec5d029e';
-- Alternado mancuernas curl martillo cruzado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c04d08c6-9744-412f-ba19-4e851106211c';
-- Alternado mancuernas curl spider (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a41d37f1-9ba5-44b6-8477-2442265baff4';
-- Alternado mancuernas curl Zottman (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'faf72afc-fb8f-45a0-8b21-3de57e08b8f2';
-- Alternado mancuernas elevación frontal (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1480313d-f60b-4051-962a-7dd89993f28f';
-- Alternado mancuernas media rodilla en suelo press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f8f2f506-6379-485b-b388-dff5e463b4ad';
-- Alternado mancuernas press Arnold (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '03659fee-6060-49fe-b76e-c6192085d5fd';
-- Alternado mancuernas press banca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '55b36fd3-45c2-467a-8de8-fdcf377d707a';
-- Alternado mancuernas press banca declinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '85fc64d8-7c41-4c6d-8587-864b984ea785';
-- Alternado mancuernas press banca inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '226d7739-87a8-4004-b9a4-3070346bba92';
-- Alternado mancuernas press de suelo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '34ff2548-398c-4438-bf20-f924b25decfe';
-- Alternado mancuernas press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '59f4c719-550f-4649-9add-aafaf4c59e9e';
-- Alternado mancuernas push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4080bf93-86f5-41eb-958d-cc06de0046dd';
-- Alternado mancuernas push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '123233aa-a0e3-4871-987e-352a49610289';
-- Alternado mancuernas remo en banco prono (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9b2b0bee-c837-40e7-96be-d5cc0d506312';
-- Alternado mancuernas remo inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '42782751-bfab-423c-a794-494f4b394760';
-- Alternado mancuernas sentado curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '18635437-8901-4fdb-9629-749c8bb52218';
-- Alternado mancuernas sentado curl martillo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '591cb151-6f33-4b76-a33a-9698559516c0';
-- Alternado mancuernas sentado curl Zottman (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5339f43b-0f13-4ec1-9182-00cbd706f9c6';
-- Alternado mancuernas sentado press Arnold (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a060b54e-c33b-4247-9d59-699d21ad23e4';
-- Alternado mancuernas sentado press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a2689f3b-f6e4-4a02-bace-08875e165456';
-- Alternado mancuernas sots press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7f912827-d5df-4003-963a-ba354e912484';
-- Alternado mancuernas thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '02d2de01-792f-40be-a402-fb7b90b39cfe';
-- Alternado mancuernas top down press banca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '07f187d1-9316-49b8-b7af-b38455992790';
-- Alternado mancuernas top down press banca declinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd3fbde9a-fac0-4374-9723-81bf1ac0bc1e';
-- Alternado mancuernas top down press banca inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '690e4c89-35c2-4124-875c-635ef6b1c4fc';
-- Alternado mancuernas z press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2fb41552-93ea-4c52-9ff6-a33cdf09434b';
-- Alternado una mano arrodillado around the world (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3cd29579-6b8d-4832-a610-3b50ee898c0f';
-- Alternado una mano clubbell círculo interno a shield cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ab4bcbdc-3a61-4407-bf52-a71d8f8b5273';
-- Alternado una mano clubbell inverso molino (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '881c4857-4f49-4eb2-83ac-0a45a33dc85c';
-- Alternado una mano clubbell molino (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '216e1deb-5a90-4028-8a73-d46b3f7cd129';
-- Alternado una mano clubbell side a balanceo lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7463bfda-47de-42ed-8c2d-daf05223258b';
-- Alternado una mano kettlebell alternado staggered stance balanceo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '78d2fc35-3188-4aa2-af49-2925ac1b863e';
-- Alternado una mano kettlebell around the world (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '395699d1-cc17-4e32-8c1c-ffde179f040f';
-- Alternado una mano kettlebell around the world high catch (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '352e4b25-b181-46e6-855e-be2aa7980692';
-- Alternado una mano kettlebell around the world high catch a sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '30d5a228-04c7-4e8e-a455-ade4481a9865';
-- Alternado una mano kettlebell arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '44eeb22e-4b61-45eb-b80a-36c0fd207f6d';
-- Alternado una mano kettlebell arranque a sobre la cabeza sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b25f3e1c-ce35-4613-92a9-81fed1888bb6';
-- Alternado una mano kettlebell arrodillado around the world high catch (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8a318a88-c12c-4beb-8551-32a568b6c9e5';
-- Alternado una mano kettlebell balanceo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '569bc907-2aee-4506-9f19-09132a121182';
-- Alternado una mano kettlebell ballistic remo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '568a7f03-286d-4159-b58e-79f30ffc20c9';
-- Alternado una mano kettlebell bottoms up arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '84bae352-efba-4f3f-be71-1b2417244ce8';
-- Alternado una mano kettlebell bottoms up cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b4f7a9e3-7a4d-48e8-995a-2231df76af5d';
-- Alternado una mano kettlebell bottoms up cargada a press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'de70dc6b-29bc-4f75-8039-379c837946cd';
-- Alternado una mano kettlebell bottoms up cargada a rack frontal sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b99675c7-94d1-4a7a-98d3-2e69179e76a4';
-- Alternado una mano kettlebell bottoms up cargada a split jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3dc45a1e-d849-468a-8477-a39b5bea6f15';
-- Alternado una mano kettlebell bottoms up cargada a thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ead5a515-c65b-4e48-b7f7-20e237c40ec0';
-- Alternado una mano kettlebell bottoms up dead cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0a45c641-85a8-4fb1-854c-8cf74dcfe801';
-- Alternado una mano kettlebell cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3198244f-f911-427f-a6d3-baae3bbd539a';
-- Alternado una mano kettlebell cargada a bent press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7e125671-764e-40d3-9d33-66cb82789f1f';
-- Alternado una mano kettlebell cargada a press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '784e0319-f700-4c7c-831b-ebdb083f75d9';
-- Alternado una mano kettlebell cargada a push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5864b923-5809-4b7a-98f0-49eba2717edf';
-- Alternado una mano kettlebell cargada a push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'febd6966-b39c-4052-8ec9-c0a0ee8eae9f';
-- Alternado una mano kettlebell cargada a rack frontal sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a79e9401-7077-48da-8b0c-c40d7a4da95f';
-- Alternado una mano kettlebell cargada a split jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '02c9ed5e-9e39-4a35-a1f3-b020e4bc5e89';
-- Alternado una mano kettlebell cargada a thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '57077ffe-76b1-4101-9b25-48781a7cc91d';
-- Alternado una mano kettlebell dead arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1eb1df2f-91a0-4e47-a47d-392ad2ff5f86';
-- Alternado una mano kettlebell dead cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '735631f3-2463-49f8-b7bf-ea97f872cffe';
-- Alternado una mano kettlebell dead cargada a press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8976b3c4-8afb-4e71-87dd-4f9f728fae43';
-- Alternado una mano kettlebell dead cargada a push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'db86eaf4-899b-4854-8756-ba3778a5391b';
-- Alternado una mano kettlebell dead cargada a push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e2239d8c-8f45-40e1-8598-b3b22c2b094d';
-- Alternado una mano kettlebell dead cargada a rack frontal sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9a959889-5743-4b8f-9fbf-47920b648214';
-- Alternado una mano kettlebell dead cargada a thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2b9386fb-4474-4a55-94ca-bcf50526de12';
-- Alternado una mano kettlebell dead half arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e4d762b1-4a5f-4058-a991-ab046cc69c45';
-- Alternado una mano kettlebell half arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5c382101-9773-4cb4-a676-f33e7ecca451';
-- Alternado una mano kettlebell knee flotación quadruped jalón through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'dd44c801-b477-43a2-a506-439a710fa161';
-- Alternado una mano kettlebell low hold alternado zancada lateral (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '7b3cb12e-4191-4af7-9080-0b30ec6e829e';
-- Alternado una mano kettlebell media rodilla en suelo around the world high catch (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '022e1dab-c344-4836-b895-203005e6e9f0';
-- Alternado una mano kettlebell outside balanceo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0b800c15-64b3-4f6d-b0f4-a4e306f03bd7';
-- Alternado una mano kettlebell pies elevados plancha jalón through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fc1ade85-75b4-432f-b1ea-929d95fedeee';
-- Alternado una mano kettlebell plancha jalón through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a01934ec-dbca-4f00-bfe0-62e5f34cad84';
-- Alternado una mano kettlebell remo Pendlay (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5f47cb75-be24-4b9e-8fd9-728f5dcc209b';
-- Alternado una mano kettlebell start stop arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '43c85759-6ed7-4242-a0ab-34bd6d6eb601';
-- Alternado una mano kettlebell start stop balanceo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a2f22216-a202-4055-8987-980dfab3df85';
-- Alternado una mano kettlebell start stop cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7fab2663-87f1-4e20-b7e3-5e04937c3e2c';
-- Alternado una mano kettlebell start stop cargada a press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bb3004a7-d0df-428e-ac09-340dbe0f4dd8';
-- Alternado una mano kettlebell start stop cargada a push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '04e123a1-1ca6-4ebe-bf1c-ac536e2b7e0d';
-- Alternado una mano kettlebell start stop cargada a push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '69b0dda5-a7ce-4190-8dc1-996f1478f9d1';
-- Alternado una mano kettlebell start stop cargada a rack frontal sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '29c61769-5f9c-4bfb-a76f-6951e19cbed1';
-- Alternado una mano kettlebell start stop cargada a split jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '48d4bd9a-af43-4cb8-9429-78fbe4d62701';
-- Alternado una mano kettlebell start stop cargada a thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '722a0de8-15e7-47c9-86b5-bb55bf51eba3';
-- Alternado una mano kettlebell start stop half arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7c0f5a22-de1e-45a3-8ce8-12ffe74b8e6d';
-- Alternado una mano kettlebell sumo peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '63ee667c-b29c-40c6-8d13-d95fae43c005';
-- Alternado una mano kettlebell thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a42b1950-996b-4c2a-92b6-6c8c0bde8ccf';
-- Alternado una mano kettlebell waiter arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bd1ed1a7-9a76-464b-8392-a5284b8958ae';
-- Alternado una mano kettlebell waiter cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bac81ea5-77e9-4f49-9491-a4b444216b23';
-- Alternado una mano landmine arrodillado press de hombros (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cbc67121-f188-44fd-8159-1e333ae91693';
-- Alternado una mano landmine ciclista thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ef5f8573-3a4e-4c74-9867-40d616799089';
-- Alternado una mano landmine press de hombros (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ec7a71eb-fef3-40c7-a18e-68e2b6dfdcd6';
-- Alternado una mano landmine thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3bdf35bb-55bb-450a-ba29-68697ebd18bb';
-- Alternado una mano landmine una pierna de pie rodilla flexionada press de hombros (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0c292e03-f8ab-46c9-886f-7e27e2b5a679';
-- Alternado una mano landmine z press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '78a83d0c-5fbe-4e66-b9d2-1bdf27a773fa';
-- Alternado una mano macebell 10 a 2 (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3f10e3f8-c64e-4f3e-a125-99dce4f8b3fe';
-- Alternado una mano macebell 360 (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0869d981-183d-4acd-910b-ea02ecfbf66f';
-- Alternado una mano macebell 360 a curl balístico (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '993c63ea-8355-40ac-9c93-039a4319c7ca';
-- Alternado una mano macebell inverso molino (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2c87a56e-6281-43c1-b0a6-18becd1c796a';
-- Alternado una mano macebell molino (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '49ba2152-f495-46a5-aeea-1b8815eee087';
-- Alternado una mano paralelas flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fe9a0b6c-732e-4d8c-bc4e-35323d916c7c';
-- Anillas abierto back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '5b970987-7a68-4dc3-8365-ce6c7e471f41';
-- Anillas abierto front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '406611f5-8479-43ac-9e8d-9f73c311e1b7';
-- Anillas abierto front lever dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bc2c68e1-0337-4c40-af68-a833f277eacb';
-- Anillas abierto l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '7d8bc10f-c92e-4b9e-9ce3-963c33500038';
-- Anillas abierto planche (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'f494ac5e-b909-4699-a75b-06b0ce8fefd6';
-- Anillas abierto planche flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '76dcb836-5929-4c66-a7e8-416392f14160';
-- Anillas agarre falso dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6980e564-321a-47c1-8eef-10fc3217a532';
-- Anillas agrupado back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '6ec0e76b-65cc-4616-a95b-8c941f447a8e';
-- Anillas agrupado back lever con alternado una pierna extensions (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'aa97d93b-d76c-427e-be9b-8d14f1f471d8';
-- Anillas agrupado front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'bde80589-4939-4403-9e59-cfc76b321a86';
-- Anillas agrupado front lever con alternado una pierna extensions (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '19de7a37-e9b2-418a-bb60-207bab05c5f5';
-- Anillas agrupado front lever dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4cb440e1-5015-425d-afc5-802b8b772da2';
-- Anillas agrupado l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '9ed607b5-3875-4fe7-a0a0-d6140ecbd529';
-- Anillas agrupado planche (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'bec14065-c1cb-49a0-9d0b-4c4b80b9cc8c';
-- Anillas agrupado planche flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'edb38521-e68f-4eb3-be78-f624b3e29ec6';
-- Anillas alternado flexión con extensión de brazo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '743e15e1-e4c4-4001-b79b-680b1def5b00';
-- Anillas apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '03ab6734-5185-4d2a-9472-954ce488a9e0';
-- Anillas arquero dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '017e8e42-2a81-4ca4-ae02-2a747dede73c';
-- Anillas arquero flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f998472a-d059-4267-866b-ad56c1b08dea';
-- Anillas arquero remo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '26aa56e7-1693-4a71-bd07-f6be2316f343';
-- Anillas arrodillado roll-out (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cb1623d9-1a7a-486b-ad86-d75bf621dc4c';
-- Anillas back lever agrupado avanzado (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'b4dc7c7a-5f53-4226-a113-a700ddd3af89';
-- Anillas back lever salida (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '53831356-25f8-41ec-b8aa-f3251800426e';
-- Anillas brazo y tronco flexionados press parada de manos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '34aada3f-f2bc-4dbc-b542-4b9ee06c58f6';
-- Anillas circle front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '3b99ecaa-3a84-4899-ab81-226cfd7101bf';
-- Anillas colgado alemán salida (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '73af4919-109a-43ad-8650-da863e8020b7';
-- Anillas colgado invertido (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '358c1ed3-736a-47a6-86ba-cdcb1bf70cf4';
-- Anillas colgado muerto (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '31776820-3a5b-4f5c-85d5-c253f4a1c51d';
-- Anillas colgado muerto a front lever dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5de16824-b8f2-4abc-8c96-60d29b9151c5';
-- Anillas de pie roll-out (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fd21c76c-90d3-4765-aa7d-0ba612b543fb';
-- Anillas dips (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f9873100-f29a-4a4a-bbce-47cbf27e4547';
-- Anillas dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '697c6499-dcc1-462f-b7b4-4931090a8985';
-- Anillas dominada búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3fb418ac-cb28-4c32-9e6e-2fa1e93360f3';
-- Anillas dominada búlgara con L-sit (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f7d30949-87ee-4824-ab30-cc9128f400c6';
-- Anillas dominada supina (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '74ef478e-1db5-47a2-ae78-48e5d444b4be';
-- Anillas dominada supina Gironda al esternón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'da5a74ea-1390-4c48-a35c-60314b126a71';
-- Anillas escalador (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e926acf5-7029-4a80-a249-7f6af368aa8c';
-- Anillas escapular dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1fe82e92-21d5-4a2f-a3de-6892d27e3b5c';
-- Anillas estricto muscle up (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3c7db879-a6dc-4038-8011-b067718e91ff';
-- Anillas excéntrico dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '12603f96-12cd-4137-a426-725d7ea3d19d';
-- Anillas excéntrico dominada supina (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0d10aadd-9e22-4230-aa85-7f6c5ee8b33b';
-- Anillas flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6998d5ac-42a7-4cd4-83bb-81edcae492fb';
-- Anillas fondos a parada de manos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '264b1be0-85d5-4ee5-8b6f-46155d0e4525';
-- Anillas fondos straight body press a parada de manos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c6d4d0e9-9b13-4a05-a5aa-60b5c7e633ad';
-- Anillas front lever agrupado avanzado (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'b836aa0f-a648-407f-a426-14194aaf5f79';
-- Anillas front lever agrupado avanzado dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'af48571c-7a40-4276-bdc8-a657ce7d1788';
-- Anillas front lever jalón a colgado invertido (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'be681538-3d7a-4c0b-ad12-1c1a8cac9239';
-- Anillas full back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'ce74832c-e1d8-4c8e-b0f9-77d1a5755340';
-- Anillas full front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '13a54b09-0698-4200-97c2-023665086eec';
-- Anillas full front lever dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3ac43d2a-4334-446d-b595-7e7b389362f4';
-- Anillas full planche (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '3c8b9223-6616-4b45-b69d-e5f9058cfb8b';
-- Anillas full planche flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b6e161fc-d89e-4b7f-8682-952d83f0d40b';
-- Anillas grip abierto planche (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'ec242398-983d-414c-bf17-ad64de13bca5';
-- Anillas grip abierto planche flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4f71c82e-a616-44e7-b59b-0361f3a22ee1';
-- Anillas grip flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fcc9bbde-75e7-4cfb-9d92-caeccd6cd0ca';
-- Anillas grip full planche (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '3dca617f-9f99-41bd-95e8-a314c1a7a53f';
-- Anillas grip full planche flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '46a5ab17-7786-470d-bd46-85044af41315';
-- Anillas hanging agrupado l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '0a197f62-761b-4add-a519-8120cb30d852';
-- Anillas hanging elevación de piernas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '21e6b2f2-2ae0-4121-be8f-ddab94d2a61c';
-- Anillas hanging elevación de rodillas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '25a1536a-c65e-426f-8ff2-67fc0de0e70d';
-- Anillas hanging l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'af94594a-b247-456d-8b10-e38254d76805';
-- Anillas hanging oblicuo elevación de rodillas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f4cbf99d-52fb-4d43-bf45-a4d51c059bde';
-- Anillas inverted iron cross (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd7722f11-68ef-404b-b9d7-f2654fa29736';
-- Anillas iron cross (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b843ddec-946f-464b-96d2-334f0557b589';
-- Anillas l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '6801bde8-df55-40b7-b3cf-11a9fab88a10';
-- Anillas l sit a agrupado planche flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'be0b0e9d-4e48-4805-ae0c-f5d116d49e5a';
-- Anillas l sit arquero dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'de83d86f-3fe5-4110-9f5c-a7fc34fa268d';
-- Anillas l sit dips (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'a3e9e217-53a4-4f4f-a79c-aa3e07845ead';
-- Anillas l sit dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '71e46f8e-3abc-4c4c-8c77-6ecf4657ab8d';
-- Anillas l sit dominada supina (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9a3e2414-cf7b-498c-a074-a71b74c99a44';
-- Anillas l sit muscle up (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '3e8d6282-88d5-4761-a2a2-4414931bb4dc';
-- Anillas L-sit colgado con patadas flutter (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'ce92fad4-e889-4740-9670-c99ab20c889f';
-- Anillas libre parada de manos flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '95015d73-03de-4438-96e8-558ffdc1f162';
-- Anillas limpiaparabrisas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '367b7576-3ac3-42ba-b4df-57156436eeb4';
-- Anillas maltese (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd55fa32b-a7df-40f8-a5e1-bf8fe3aef8af';
-- Anillas maltese flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2a3b8f24-8989-43e8-9741-ac30b85de99e';
-- Anillas medio acostado back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'd8c6d946-d2dc-456e-a74f-e601b0f56769';
-- Anillas medio acostado front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'bd00eaf5-41b8-49e6-93c6-de67c35b217b';
-- Anillas parada de manos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '25ae0c76-bdcc-448f-8023-c57291e76f66';
-- Anillas parada de manos a elbow lever a parada de manos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2e49715c-b110-41a6-afa5-01ddfbea6fed';
-- Anillas parada de manos lower a back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'd14ce512-b79a-4731-b334-20e183f9b485';
-- Anillas pelican curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f092d052-b888-476c-a7a6-8082095fe168';
-- Anillas pelican flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '01b81ca0-30df-4361-a1db-6775225fea2d';
-- Anillas pies elevados arquero remo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a9f33394-dc94-49d3-bdf0-bdeca3e18cb5';
-- Anillas pies elevados escalador (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '72997e1d-f371-4f3d-b9cc-0c6055ab7a3c';
-- Anillas pies elevados pelican flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0cee3cfc-48fc-4cec-810f-8ba866c8fc80';
-- Anillas pies elevados pike flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd6d26337-221f-4b67-a569-15f7f9478cf7';
-- Anillas pies elevados remo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7bf427a1-8a1e-4269-9524-d21d44a592ff';
-- Anillas pies elevados remo búlgaro (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f35be051-bcea-4c5d-bba9-bd6f3d3feb4f';
-- Anillas plancha (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '872f4058-d2c1-4797-bcdf-9d27d70acd37';
-- Anillas plancha lateral (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '0286a987-5a1d-46d3-9d2a-513469967dc4';
-- Anillas plancha lateral reach through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f2ab21fb-495a-4eb7-9ccc-0f40852086ee';
-- Anillas pseudo planche flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd6dab570-0d56-47fc-9339-c323946e4bcb';
-- Anillas remo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c6522a96-cd45-4cad-aa66-7ab4afed149c';
-- Anillas remo búlgaro (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a645fc26-db0a-40d5-862c-26473858537d';
-- Anillas rodilla flexionada limpiaparabrisas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '90e539d1-2402-463c-9190-bdd50b797dbf';
-- Anillas rodillas a codos colgado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f815a6d9-31d1-47de-b2fd-99c3915e43f4';
-- Anillas rodillas a muñecas colgado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e054fc80-26c6-4c27-b967-54fa2c6a1d7c';
-- Anillas shoulder stand (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7492875f-91a8-40d2-a432-6462d703a162';
-- Anillas sierra del cuerpo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7e8e3630-32df-450b-83bf-f17be1573fb6';
-- Anillas skin the cat (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '39241e7b-9bf0-4e83-8396-5bc0d6478b84';
-- Anillas straight arm l sit abierto press parada de manos (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '1ad4f4e3-a7b9-45fe-8d34-d57bcb6b0e02';
-- Anillas straight arm pike press parada de manos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5cb09f8e-22f6-4c0d-9d14-2a3da204b555';
-- Anillas strap bulgarian parada de manos flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9a9e2e9f-b882-4c46-a1c7-06e064c57f80';
-- Anillas strap parada de manos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '268db53c-4728-4534-85d3-41e90d123b8e';
-- Anillas strap parada de manos flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '626311e8-6193-4f63-9b4f-e99914635e9d';
-- Anillas support hold (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '4e30c658-a49f-4777-9f93-cb68e607c464';
-- Anillas turned out l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'a269fcb8-fdfc-4521-a186-40bb6d8bd486';
-- Anillas two finger dominada supina (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '39744f85-885b-419d-adb9-d41744f132a4';
-- Anillas una pierna out back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'a31f2105-4838-4f69-81cf-c1b7518859b0';
-- Anillas una pierna out front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '7ead17fc-8039-419a-93b2-31aa6704b01d';
-- Balón de golpeo alternado rotacional sobre la cabeza slam (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b16353ec-597b-44eb-8b0f-9cddfedeb8aa';
-- Balón de golpeo arrodillado alternado rotacional sobre la cabeza slam (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '09335355-a7d8-4a48-8700-b16d0b49e7d7';
-- Balón de golpeo arrodillado sobre la cabeza slam (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '966aa381-d5ed-4f79-9e4f-2d7b81d1114b';
-- Balón de golpeo giro ruso (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '86cc93ed-451c-442a-989d-244f4a759766';
-- Balón de golpeo isometric sentadilla búlgara low a high corte (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '62668400-f8f7-4cfc-8d5e-9cee36978be2';
-- Balón de golpeo media rodilla en suelo low a high corte (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '136cedc2-7a99-4db8-a26d-14cf8d0ac0bb';
-- Balón de golpeo otis up (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '319b2c59-d38f-456e-b981-fb87c61bc410';
-- Balón de golpeo pies elevados giro ruso (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd8638ea4-efec-4448-88e7-e7ef00ba972c';
-- Balón de golpeo sentadilla salto sobre la cabeza slam (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '174157a2-8a2f-4b7e-b59a-cd6f532e2c46';
-- Balón de golpeo sobre la cabeza slam (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3e32dba6-61ea-42e0-a1fe-c4e3ee4672d6';
-- Balón medicinal alternado una pierna v up (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '23a6a42e-c248-4654-82f3-c3a26085aef4';
-- Balón medicinal alternado una pierna v up pase through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b30e98e0-6273-4aec-b691-c5d6b884e5b6';
-- Balón medicinal giro ruso (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3fd41c60-12e7-44e4-b84c-59397cd2e888';
-- Balón medicinal isometric sentadilla búlgara low a high corte (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'ac191a53-a480-45d2-bd43-3244224367a0';
-- Balón medicinal media rodilla en suelo low a high corte (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '907a3c8e-3574-44e2-b5df-9172f37a2ba4';
-- Balón medicinal otis up (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9711b163-c930-4899-ba32-c9799ba3bb4a';
-- Balón medicinal pies elevados giro ruso (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2cd5b193-71c0-420d-bb95-99193e13ffcd';
-- Balón medicinal v up (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ec593542-5943-4fe3-889c-0a5be5347ef4';
-- Bar abierto back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '29eb62c6-3b27-494a-9879-3bfa92159e6f';
-- Bar abierto front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'e3c3a65e-61b4-4078-ab0b-09da7c906f9d';
-- Bar abierto front lever dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2135e5d8-0641-49a2-b73a-8984110a6c24';
-- Bar agarre falso dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fd5bd865-679c-43a9-b270-da0473445d2b';
-- Bar agrupado back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '903b668b-93f4-4af6-8a5d-3db6cb03ed98';
-- Bar agrupado back lever con alternado una pierna extensions (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '69afe98f-8129-42dc-b7d5-847c75aa7161';
-- Bar agrupado front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '47b70977-ed04-47fa-bf83-d51ee5b3ba5c';
-- Bar agrupado front lever con alternado una pierna extensions (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '23506b4e-e06e-448e-8afb-25d61814ad83';
-- Bar agrupado front lever dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '23d74de5-4ad2-49c7-98d4-67e6d60078d8';
-- Bar arquero dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3189609a-e5c8-47b9-8f25-02beb2cf0d45';
-- Bar back lever agrupado avanzado (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '05ac2f5b-8c0b-4155-9316-018f65113dd5';
-- Bar circle front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'c1d557fa-b307-4d59-af1c-52dca99e068f';
-- Bar colgado invertido (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '6d0ba729-bcad-42ab-95ae-756929879a72';
-- Bar colgado muerto (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '05ef0652-8703-43d2-8e7d-7e09ba97130a';
-- Bar colgado muerto a front lever dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6de17522-f97c-4318-8cd7-ee5821dcdee9';
-- Bar comando dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '42af5539-7e9c-4576-906e-d800b30638f8';
-- Bar crunch colgando invertido (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '39c3588b-aa14-4876-b8d0-72d808d696eb';
-- Bar dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '196897e1-a9d9-416b-94e3-f32e247a6934';
-- Bar dominada supina (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '717d6b65-e548-414a-b24b-32b0ac627024';
-- Bar dominada supina Gironda al esternón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2639a9d6-4912-474a-ae91-9c6651b1d1db';
-- Bar escapular dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9af096b2-61de-4103-bbfe-365e30457c34';
-- Bar estricto muscle up (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1a798f51-42fa-475e-aad0-9c35700901c8';
-- Bar excéntrico dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c17fb253-0faf-4688-97d4-b1c716c28b46';
-- Bar excéntrico dominada supina (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4150cf69-fabc-4273-acd5-302220c426a0';
-- Bar front lever agrupado avanzado (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '3bcc057c-4897-4965-9688-18f1a5c7802e';
-- Bar front lever agrupado avanzado dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f24e1c4e-4a1f-472f-a266-58928995176c';
-- Bar front lever jalón a colgado invertido (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5994b474-40d8-439d-913b-a9c4345a930a';
-- Bar full back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '64416a6e-6561-4286-940a-149634863e52';
-- Bar full front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '3e17e9cf-b009-45b2-a6d0-af7fb3ed228c';
-- Bar full front lever dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'abb3e799-361f-4503-9e62-8a7191428491';
-- Bar hanging agrupado l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '29dd470b-f678-45a3-a715-1d91d5bb43b9';
-- Bar hanging elevación de piernas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8b37b0f9-bc14-45e9-8e75-a146d50fd490';
-- Bar hanging elevación de rodillas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9c1f928f-2aa0-48c5-86e2-79884db2059d';
-- Bar hanging l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '4c2f25b8-69f5-4645-bcf7-5d1e1f216e1d';
-- Bar hanging oblicuo elevación de rodillas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '58885a62-8da2-4f01-99b7-50292ae86ef7';
-- Bar hanging pies a la barra (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1d32e38b-71a2-42b5-9534-70e2e4514abb';
-- Bar l sit arquero dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1a01709d-5037-450a-82d8-f505234b5cc2';
-- Bar l sit dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ac5c30a1-5e22-4210-bfc2-4022f0f3cbbe';
-- Bar l sit dominada supina (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '49b90fbf-48eb-4aa3-86dd-4d1d0d25072b';
-- Bar L-sit colgado con patadas flutter (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '2346da69-17a0-40d3-9236-a90c6c7c1ea8';
-- Bar limpiaparabrisas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c7386739-6992-4b20-b4e9-7a44cc2a7f2c';
-- Bar medio acostado back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'a69758df-b84b-4b1c-919c-486fba6c2091';
-- Bar medio acostado front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '67096da4-f08d-46e1-86ee-53548bba882e';
-- Bar rodilla flexionada limpiaparabrisas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4fa466ba-c9b2-4f43-9253-373c13d13013';
-- Bar rodillas a codos colgado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0ec2af48-a352-4f9e-9bb4-17e6bbd353e7';
-- Bar rodillas a muñecas colgado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2510aa98-2d09-4d8c-969d-8e851fc5be5b';
-- Bar skin the cat (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '3938bcec-427b-46f8-9ba3-25a239a3bef9';
-- Bar una pierna out back lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '66fde0c2-4701-4264-94c2-33e511f34a24';
-- Bar una pierna out front lever (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'ee27e701-0e71-4d26-a290-e82bc5122ec0';
-- Barra agarre de arranque peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd832d4f4-c9dd-436f-9e73-899b82f791af';
-- Barra arranque colgante de fuerza (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c63426f7-6088-4ab7-b8b3-cf9e823c1e2c';
-- Barra arranque con balance (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9fd3599d-67f7-455b-9877-10a07d418c6b';
-- Barra arranque de fuerza (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '062a334f-71f6-4a1c-b424-05db48ba1014';
-- Barra arrodillado cuban rotación (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '721b6672-0ec2-41f1-b25a-14b254fa54df';
-- Barra arrodillado curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bf297544-2266-4cc5-a93e-13492edf26ab';
-- Barra arrodillado inverso grip curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '63ae7b57-b23e-41a6-8b3e-da1c660cf439';
-- Barra arrodillado press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3cd7f96f-f3fd-4e56-a708-f6fcf98eb79b';
-- Barra arrodillado roll-out (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fc936d0b-4b8c-45c2-a556-afdcb0e59729';
-- Barra arrodillado sobre la cabeza tricep extensión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e66afd49-bd61-424e-a24b-ca3e519a919f';
-- Barra banco declinado skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0e4e5138-bbb7-4307-8d22-ef1753887df7';
-- Barra banco inclinado skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '26f51041-80fd-4d88-a6f1-02d4bfcf1e95';
-- Barra barra alta sentadilla trasera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a06ad781-f387-4b54-9372-351bea697b6c';
-- Barra barra alta sentadilla trasera con pausa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0edc432a-eee9-49fc-bf39-e7413aaf073c';
-- Barra barra baja sentadilla ciclista (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a119e043-03bd-44b3-b845-d1cb66df5a1d';
-- Barra barra baja sentadilla trasera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd5d193d7-a2a4-47a4-888b-51a29c9219b1';
-- Barra barra baja sentadilla trasera con pausa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'aa9370f5-d442-49e7-a256-bb8aa53822ce';
-- Barra block jalón peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e014c369-87cc-4fe7-b538-0664c2033eda';
-- Barra bombeo de rana (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '22a83b60-bc20-452e-ba2e-a31725bbc5b2';
-- Barra box sentadilla trasera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c103e3a4-64a0-447e-9456-096987fbbff3';
-- Barra cargada colgante de fuerza (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '675c0b05-40a9-422c-b273-03d2dcfa2f80';
-- Barra cargada colgante de fuerza a jerk en sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '40187370-5af8-4ab3-a5df-f75739d2a913';
-- Barra cargada colgante de fuerza a press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4c4ed75f-c040-4ef6-ac02-2938d89d9576';
-- Barra cargada colgante de fuerza a push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '66c8cfcc-877c-4c6b-817b-7ac3e8f0ce93';
-- Barra cargada colgante de fuerza a push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8d2b7e7d-bc04-4caa-a7aa-ba61e6361756';
-- Barra cargada colgante de fuerza a rack frontal sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'dc18c7fc-0355-461e-afad-059d1666434d';
-- Barra cargada colgante de fuerza a split jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c3bffad0-dd90-4fa2-aab4-6159a0cd6eaf';
-- Barra cargada de fuerza (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '539deb5d-c155-4781-9f9a-74a86a77484b';
-- Barra cargada de fuerza a jerk en sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '008fa0f7-6d22-4b09-8c85-8b69d240711e';
-- Barra cargada de fuerza a press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3b36db19-e317-41c7-a84b-74dc869d8da9';
-- Barra cargada de fuerza a push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ac37c822-8d5d-4d1c-90ee-86881a89e958';
-- Barra cargada de fuerza a push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '322844ed-a1c7-44ce-a91f-922f79a91b8d';
-- Barra cargada de fuerza a rack frontal sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9d9fafbc-6fd7-45ee-a205-5489781c094f';
-- Barra cargada de fuerza a split jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2e493057-4051-4c59-a8d2-e7719f0ff7ba';
-- Barra ciclista thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f1972ad8-8e8c-4c45-9d23-c111f2ff8c29';
-- Barra close grip inclinado flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '55822f1a-659b-487c-966f-909228712f0b';
-- Barra close grip press banca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8a987266-ed76-42f2-b6c6-b9b29bf1d820';
-- Barra close grip press banca declinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd4fbd981-de54-4a7f-a642-fc23209c905f';
-- Barra close grip press banca inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6f327fb7-7f8c-4559-bb87-903c9d91686c';
-- Barra conventional peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0f0b7566-42e8-4c0c-9a4d-339242d79f08';
-- Barra cuban rotación (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b8fe80b3-8237-4c49-9bd7-ad4723a96eb3';
-- Barra curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6697edd6-b1de-4f6e-8ca7-47663f091473';
-- Barra curl spider (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3604ddf3-cfb1-4bd8-93ea-15886c158dce';
-- Barra de pie roll-out (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2e63613e-c0ef-470e-a781-7c0d078b0148';
-- Barra de pie sobre la cabeza tricep extensión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0938af90-92ec-44ff-b748-bf28766a4de4';
-- Barra deficit agarre de arranque peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '920f9f4e-ca72-4508-a387-9932d30a858e';
-- Barra deficit peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '87cd44e5-4ee2-4165-b686-58bfca0734d8';
-- Barra elevación de cadera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4c527fb9-284c-40eb-b495-7b6c1075b060';
-- Barra elevación frontal (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '577d5609-863e-4746-a28f-10d8b3c29aa8';
-- Barra escalada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '14849fae-e374-450f-9e3e-a79e89dcce0b';
-- Barra floor skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd68574e0-0df1-4a49-8712-0ce5a652acc4';
-- Barra good morning (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e8aeea45-c399-4600-9d38-da134569980f';
-- Barra halting peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '811c478a-1833-4237-9055-851a579f71d0';
-- Barra hang sentadilla arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '37e493a8-0ef2-4964-9804-871930bcc531';
-- Barra hang sentadilla cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '04bec9ac-271b-4f63-bdb8-b97f3d584ab6';
-- Barra hang sentadilla cargada a jerk en sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '601267cb-f049-4505-9a48-ffaf7a405e47';
-- Barra hang sentadilla cargada a press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bfadcad9-4959-40f5-87f3-550107e93b55';
-- Barra hang sentadilla cargada a push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1d789b76-4119-439e-a438-fbcbf7d5a826';
-- Barra hang sentadilla cargada a push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6291037d-688b-4ce1-b621-19fd77431536';
-- Barra hang sentadilla cargada a split jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4b78c14f-e04a-443a-bf29-3f02d6f30bde';
-- Barra hang sentadilla cargada a thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3744a941-8411-4f9c-8bb7-74d47886e8ee';
-- Barra inclinado flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e3251d7b-4b2e-4004-8446-6ad1d2256557';
-- Barra inverso grip curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'da5d9866-af0d-415e-ba0c-090e9738c5aa';
-- Barra inverso grip elevación frontal (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '13df3013-3bc1-4fd7-8c56-92e54730ddfb';
-- Barra inverso grip inclinado flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9671efc0-fcd6-47f3-ab87-db50aa407fbb';
-- Barra inverso grip press banca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '55f8cee6-1108-4b23-838e-9d2eba65abd6';
-- Barra inverso grip press banca declinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '03e3b925-d697-43f7-97c0-74ef413fc763';
-- Barra inverso grip press banca inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2d4a0947-230d-4042-bdc4-62171f4cbfa8';
-- Barra inverso grip press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '498c4e20-2c2a-4159-8630-3e043fd42e4d';
-- Barra inverso grip remo inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd3026187-0196-428b-9589-6e9d6b37784b';
-- Barra jerk de fuerza (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7dc70c27-e713-46b7-9ad6-bfb81602810b';
-- Barra jerk en sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4fa910c5-6cb4-445d-9664-23d11a0e49c7';
-- Barra limpiaparabrisas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c9e16e61-8d60-4690-b134-bf01363394af';
-- Barra media rodilla en suelo press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3d2d1237-1724-4bc2-820d-9d4d5610a63f';
-- Barra peso muerto rumano (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6d879aec-3541-4d31-86e4-33bd582a6568';
-- Barra pies elevados remo invertido (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e23284b5-fca0-4d70-813a-5c716b31d9ea';
-- Barra press banca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0ab620e3-1278-44ef-a049-2f4ee44fb05b';
-- Barra press banca declinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '69db348d-915a-4314-8fe5-c3ac63c82b5c';
-- Barra press banca inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a0d83d7e-c7fe-44a7-94b6-3fac4aa9e56e';
-- Barra press de suelo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '20e81ad1-7c53-4379-9711-1ad1a1d9a4f7';
-- Barra press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c7aac328-426f-4e5b-8ad4-a9d389304758';
-- Barra puente de glúteos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5316083f-e754-45af-beba-6b12f555078c';
-- Barra puente de glúteos con pies elevados (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '42d0adc0-6bbd-488b-8197-e40b68738463';
-- Barra push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cda09378-4155-458a-adaa-b38ce9fcfbb4';
-- Barra push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fbda6574-8391-4b91-b14c-cf6a9e7aa174';
-- Barra rack frontal alternado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5dd3d3e5-160a-41fe-9499-b1e62277af27';
-- Barra rack frontal alternado subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a7e849e9-68ed-4842-8226-a4dad1c27d08';
-- Barra rack frontal alternado subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a5885f3d-5bf5-4e76-88c6-2411e03b35a5';
-- Barra rack frontal alternado zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c925221e-ce06-47cb-bfcd-87639ee8683b';
-- Barra rack frontal alternado zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2b38937e-fe9a-4a6f-8266-a925ac772024';
-- Barra rack frontal alternado zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ac6acf00-c9d4-4de3-acc8-988f9bcb556b';
-- Barra rack frontal alternado zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3af743b6-6e97-4898-a9c2-f13387f0fffe';
-- Barra rack frontal caminata cargada (null → distance)
UPDATE public.exercises SET measurement_type = 'distance' WHERE id = '40f33489-4c3a-4320-a9a5-b4f0200da6bc';
-- Barra rack frontal elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '43e2804a-d09e-45a0-a12e-cec25eeffaa1';
-- Barra rack frontal isometric sentadilla búlgara elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1655ca79-764f-44b6-b594-6cd6f1992633';
-- Barra rack frontal isometric sentadilla búlgara pie elevado elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '93b9aa4b-e0bc-4b5a-b36a-b2614f4a0f45';
-- Barra rack frontal marchar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '73249151-13f9-4b2a-a562-9d10527bb8da';
-- Barra rack frontal pie elevado rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ede7f1bd-c177-4c48-bab2-cbc8d329fe97';
-- Barra rack frontal pie elevado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '52b75de1-e0aa-40df-a9fa-54b948b2e37c';
-- Barra rack frontal pies elevados elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '39efc47b-ccfa-4e72-95f5-06d0ddfb3fad';
-- Barra rack frontal rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '871ab2d2-b875-479d-b34a-883dcd56f151';
-- Barra rack frontal sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a2d95aa3-05d9-40e7-be9f-ef551ad9fb29';
-- Barra rack frontal sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '92c6f153-d7dd-4183-9213-c18f2f8aa3ea';
-- Barra rack frontal sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e02f5a65-14ab-48a5-87f8-1961abcb35ac';
-- Barra rack frontal sentadilla ciclista (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bccfbd3d-76d0-4523-97dc-143b44e061bf';
-- Barra rack frontal sentadilla con pausa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '12d957d1-22d9-4996-b838-ce2d82c1df18';
-- Barra rack frontal sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '17863991-aa97-4047-bff6-52bfbf6fb1d9';
-- Barra rack frontal sentadilla cosaca con cambio bajo sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '55e9ea10-6972-4963-8d02-9003904c7259';
-- Barra rack frontal sentadilla pistola (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b4807566-628f-4f39-9795-0e4b07943d89';
-- Barra rack frontal subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0bd9826f-b999-4e46-965d-e6be628ff77e';
-- Barra rack frontal subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '63c395a1-b5e1-4b4b-bed1-b5d2dca691c8';
-- Barra rack frontal zancada caminando (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '57798cea-606e-49d6-9380-7933195aafc3';
-- Barra rack frontal zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8b69d817-1ec9-426f-9527-2ab405064aa7';
-- Barra rack frontal zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7627eea3-9caf-4647-b88b-95c854d81dac';
-- Barra rack frontal zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '613421bf-07ac-42c2-9ce1-e3328391cc36';
-- Barra rack frontal zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'edb65723-b4bc-47a6-83d6-9cbf5a5c6df1';
-- Barra rack jalón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bab2ec5a-f59b-4d33-8323-ef9d3b300f23';
-- Barra rack trasero alternado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7d3d6432-5f69-47d5-b499-56dff6668ecc';
-- Barra rack trasero alternado subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2ec81392-c7c0-4549-b38f-e6ff4d24c9b9';
-- Barra rack trasero alternado subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ee89e9a3-dc3e-490c-a99e-214c9d05737d';
-- Barra rack trasero alternado zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '02b403a4-5304-4c40-85cc-8a85b32f31f2';
-- Barra rack trasero alternado zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '95869c41-cad2-49c5-9310-65e49086face';
-- Barra rack trasero alternado zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '00b88015-aa84-4211-a01f-f579512564a2';
-- Barra rack trasero alternado zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '847d9c02-67b2-4797-8bbe-0313c98421fd';
-- Barra rack trasero caminata cargada (null → distance)
UPDATE public.exercises SET measurement_type = 'distance' WHERE id = '9f9d35ad-1bce-4fd9-9ac4-4117e4e84d14';
-- Barra rack trasero elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e70caed1-f835-41bf-b206-0461ed6153b7';
-- Barra rack trasero isometric sentadilla búlgara elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3afbd413-7856-44e2-b2ae-6f6446a72cf4';
-- Barra rack trasero isometric sentadilla búlgara pie elevado elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '439a4914-7d18-41c8-8c88-b2fb8b3924c2';
-- Barra rack trasero marchar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bc8b8130-1446-4ce3-9006-5d5a03762939';
-- Barra rack trasero pie elevado rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '73c008d3-e923-4ee1-bbb2-12e982d00f62';
-- Barra rack trasero pie elevado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b091332a-0e2e-47be-a669-678789c89597';
-- Barra rack trasero pies elevados elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f0de099a-812a-4bec-9b12-59b46e8f8166';
-- Barra rack trasero rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e7f5221f-9160-40d1-8686-0d3a3773d448';
-- Barra rack trasero sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8dad8c9c-72c9-4b5c-97e2-07cbf57e0888';
-- Barra rack trasero sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '98885943-f13c-4fb2-96eb-c40b5a261617';
-- Barra rack trasero sentadilla ciclista (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c1333560-c6e7-4ada-a680-f1a4ea78417e';
-- Barra rack trasero sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ae3178d3-c842-41f9-9483-da4d56c22b21';
-- Barra rack trasero sentadilla cosaca con cambio bajo sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'de199550-26ed-4501-8ee5-a753de414f86';
-- Barra rack trasero sentadilla pistola (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '40225783-d991-4941-9588-f7f142da51a2';
-- Barra rack trasero subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4f41bc0d-f6b6-4821-a594-611b2aeb8ec1';
-- Barra rack trasero subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a7277cb4-2087-492a-be20-7076bb719da6';
-- Barra rack trasero zancada caminando (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3b2b4a38-4bee-4589-8584-bdd8fe6fd3a9';
-- Barra rack trasero zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cd2af2bb-99f1-4813-8bae-beb6caee57f7';
-- Barra rack trasero zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bc5482f0-238c-4867-9331-87c7d92e6817';
-- Barra rack trasero zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '08b20543-9cec-4af9-a5ed-a9d282cce2d4';
-- Barra rack trasero zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '80ca3476-0428-4a7b-9bce-1ac32fd6cd07';
-- Barra remo en banco prono (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6918e89d-0a93-4b02-9ad1-3eeb25a831a4';
-- Barra remo inclinado (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4b62d5cd-0187-477f-9158-90c2cf73e53b';
-- Barra remo invertido (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c31a4b76-a2cf-4cd6-9d59-395272ad6e01';
-- Barra remo Pendlay (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '66434d26-c396-4c58-87d7-f8c90adf40c8';
-- Barra rodilla sobre punta sentadilla búlgara thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c8f5df1e-3958-4124-9ac7-9df45a978945';
-- Barra sentadilla arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6d983376-cdcb-4b67-a635-1332ceb3769b';
-- Barra sentadilla búlgara thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '893d51c1-8863-42b8-9277-18ec9310ca56';
-- Barra sentadilla cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '68ff40bf-3aef-4b2a-b8ab-fa0cd6895b2e';
-- Barra sentadilla cargada a jerk en sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd27d3a5d-35de-4f24-83d3-3fa40fd5a193';
-- Barra sentadilla cargada a press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3f1455d1-5f5c-4666-9a4e-d43679e9d9c6';
-- Barra sentadilla cargada a push jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a038a018-f023-4607-8b75-28b9c27d4c52';
-- Barra sentadilla cargada a push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '36794ed3-e2cb-4d72-abe5-60bd4d850600';
-- Barra sentadilla cargada a split jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '46dcd3d6-e7b4-4079-b13b-20a03370c950';
-- Barra sentadilla cargada a thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd846d3bb-6eb2-4da5-980e-a23e3890a88a';
-- Barra sentado cuban rotación (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '839f6916-8b2b-4cf3-880a-2685fa0671ce';
-- Barra sentado elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4b9695ea-4548-4f2c-b605-502395708cdb';
-- Barra sentado good morning (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f224aa50-e1fe-4f06-b542-b83d433dadf7';
-- Barra sentado inverso grip press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7c3d903f-0791-4954-9172-99cc0feb62a7';
-- Barra sentado inverso grip wrist curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '41e7a03d-a2ae-4119-8140-add150f74159';
-- Barra sentado pies elevados elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ed0fc24f-87cd-4c0d-a1da-4b7dbf87dbc9';
-- Barra sentado press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bd09b44e-413c-41ea-9618-e2db322e3368';
-- Barra sentado sobre la cabeza tricep extensión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f022045d-d8d9-4f67-8f4c-273cfed00c9a';
-- Barra sentado wrist curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5baa3789-3b2a-40a4-a882-773be1e26e64';
-- Barra shrug (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fa80e82d-a30c-442c-b38e-a186e23d1771';
-- Barra skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2aeb4e62-bb0f-4216-85eb-f7e05f411f2e';
-- Barra sobre la cabeza alternado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6508fb4a-e4f9-4d8b-8c23-4cbbaf4b62b9';
-- Barra sobre la cabeza alternado subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2eafe5e5-abff-4ee5-a745-d8f23e757471';
-- Barra sobre la cabeza alternado subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '010cee23-b417-4336-b1b0-4dfa4737480e';
-- Barra sobre la cabeza alternado zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '537de51b-5def-43f3-ae64-e6fb034c103c';
-- Barra sobre la cabeza alternado zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cd98a174-477d-42ed-b6a3-174b8adb1d45';
-- Barra sobre la cabeza alternado zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '13a57c15-86c9-493d-9241-3eb0c00c067c';
-- Barra sobre la cabeza alternado zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '27e2829b-0846-4695-933c-ac39a54bb7e0';
-- Barra sobre la cabeza caminata cargada (null → distance)
UPDATE public.exercises SET measurement_type = 'distance' WHERE id = '9bc4a4cd-d2d8-4d28-9c35-1bebaa94f806';
-- Barra sobre la cabeza marchar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2fd8dbfe-0d87-4fdf-8696-49843e30a379';
-- Barra sobre la cabeza pie elevado rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '352d522d-d899-43c0-a18e-d46cb8893a97';
-- Barra sobre la cabeza pie elevado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0939e95a-be10-4efd-8476-a9942f01ff47';
-- Barra sobre la cabeza rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7da851ef-13f8-401e-b622-10cc17bc74f9';
-- Barra sobre la cabeza sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '070811b6-6fb4-4fb0-b16e-24359c7357c3';
-- Barra sobre la cabeza sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cee8096d-1033-4d6f-af74-8a275a2a801b';
-- Barra sobre la cabeza sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9dc047d3-2cc8-4979-a03a-032afbebd572';
-- Barra sobre la cabeza sentadilla ciclista (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd33e69a5-9ac5-400c-99e3-2f166e6053af';
-- Barra sobre la cabeza sentadilla con pausa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '56a7070b-dae6-4ffb-b134-61bdea99f141';
-- Barra sobre la cabeza sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '751534f7-767d-440e-bd2d-f0f3dbddc5aa';
-- Barra sobre la cabeza sentadilla cosaca con cambio bajo sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '58706eda-525a-448a-b02f-7f2e48045393';
-- Barra sobre la cabeza sentadilla en punta de pie (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '09bb89f9-b2fd-4b8c-a572-88ba01cc349d';
-- Barra sobre la cabeza sentadilla pistola (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a5dd9b48-128e-4b9c-915a-396552d9db04';
-- Barra sobre la cabeza subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '039b29c3-5d6e-43d0-9fba-82442fc62f0b';
-- Barra sobre la cabeza subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8d823966-7efd-44f6-bacb-f5b53cc97f48';
-- Barra sobre la cabeza zancada caminando (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e22f6f2a-2c30-4903-993a-9814f00b7428';
-- Barra sobre la cabeza zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f3342530-6de4-4dd5-a9d3-3dd7800058e6';
-- Barra sobre la cabeza zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '24b5a98f-92d8-4220-8512-93fb2e997437';
-- Barra sobre la cabeza zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '10371ae4-6ef1-44d8-941c-0fb2d960e61b';
-- Barra sobre la cabeza zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8f3e2e1c-ae22-42da-bed8-357eac80772b';
-- Barra sots press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ccaf8ebf-abb5-4af9-a9d8-14603584bfba';
-- Barra split cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e0ea62c3-3157-490b-849e-c669b575c3a0';
-- Barra split jerk (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '88bc7e61-5fb7-4711-83c7-df95a1714ae5';
-- Barra staggered stance peso muerto rumano (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '20afd9aa-2474-49e0-a30f-a4416a962d00';
-- Barra staggered stance press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0e4f891e-cf27-4148-ba92-ab98837fd64e';
-- Barra staggered stance push press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2b618330-b6a2-4708-a037-cb15b5183165';
-- Barra stiff legged peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '188caeb5-f6e6-485a-9680-9650158667fd';
-- Barra sumo peso muerto (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3189f22c-843f-4525-aa68-4beec8ff0e1b';
-- Barra sumo sentadilla trasera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fad0c8ed-b92d-42a8-9666-281c6a7d537f';
-- Barra thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f7f658a0-a540-4a28-81ff-874d7811816d';
-- Barra turkish abdominal completo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7270b4a4-bfe3-4c3f-bcf9-e4c9108f2e5c';
-- Barra una pierna de pie rodilla flexionada press militar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c7452f5b-c90e-4991-b863-5a97c5e067eb';
-- Barra una pierna elevación de cadera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '14d34c73-0378-4082-9e6c-460d9c903692';
-- Barra una pierna peso muerto rumano (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c781af22-3e2a-44f7-bfba-0cf9ee65ed9c';
-- Barra una pierna rodilla flexionada curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'deb6fdec-822b-491e-822a-19229dfcdef2';
-- Barra z press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '265d2c13-b868-4c44-a490-7e3e469b4d2d';
-- Barra zercher alternado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7d11f561-5a24-424d-a7b7-8c112cba347c';
-- Barra zercher alternado subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '061c5662-a464-49f7-a18a-fcf5a27e4001';
-- Barra zercher alternado subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd30e3a66-a511-4ce0-b869-dd7442474517';
-- Barra zercher alternado zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a6cb7edc-58a8-4bc4-afd7-8dcb22671c15';
-- Barra zercher alternado zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'aa7e5449-88d6-4307-81fc-b449d153cdc6';
-- Barra zercher alternado zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8cb52dbf-9775-4989-92f0-cfdc1b093e20';
-- Barra zercher alternado zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7d2217c7-c1dc-46b8-82af-95586e1f1960';
-- Barra zercher caminata cargada (null → distance)
UPDATE public.exercises SET measurement_type = 'distance' WHERE id = '32cf59c6-b275-45c1-9e1a-e712294b91bf';
-- Barra zercher marchar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ab2790b6-ba68-4642-b689-3095009abf25';
-- Barra zercher pie elevado rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '69102699-30d5-4ba3-9f84-bb4d849a37da';
-- Barra zercher pie elevado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e7e7896a-f7c5-447c-a72f-94ad5f6a114b';
-- Barra zercher rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7bd22639-c879-46c5-b3c3-3fbf5a878045';
-- Barra zercher sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9f8e7a88-d94c-4050-97f3-8db265444563';
-- Barra zercher sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4bf4542d-5674-444f-b21d-058052468cca';
-- Barra zercher sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f3716f45-87ea-4fb9-aa3f-6d62fae07377';
-- Barra zercher sentadilla ciclista (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '01adf668-895f-4e75-82c0-4bedf04b2392';
-- Barra zercher sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c97cd7ef-181b-44dc-80ab-b1f49ab11794';
-- Barra zercher sentadilla cosaca con cambio bajo sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ca811573-10eb-4da0-9dea-5c4d21e8f4bb';
-- Barra zercher sentadilla pistola (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '02da3000-e439-422a-80f6-614e22b5cabb';
-- Barra zercher subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ff0390a3-0dfd-47fc-b5bc-2d07c898e5fc';
-- Barra zercher subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd9e8f11d-7d0b-4b70-8cef-9980039734c8';
-- Barra zercher zancada caminando (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0b7dae05-6ce4-49dd-8851-7afcb9a34b69';
-- Barra zercher zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '927fd8ee-e93e-459d-b704-2a77ac51f5b9';
-- Barra zercher zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8930c8c7-1800-4dd5-bbd1-c8b2d42ba08a';
-- Barra zercher zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7db2cdf6-bb52-4bf7-a961-dcc9e64f684b';
-- Barra zercher zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b6f52038-1367-4658-8b54-da7dea255c7d';
-- Barra zombie sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '36710c4a-0b24-4b1f-8c8a-a2694f6eef1b';
-- Barra zombie sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'dcf6a7a2-03b7-4876-9fba-07c37029c445';
-- Barra zombie sentadilla ciclista (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1d0a5a8f-8301-4c17-aafa-5ef8c3c4044d';
-- Barra zombie sentadilla pistola (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e314a282-2da0-47c8-93a8-e311a2dedd5d';
-- Barra zombie zancada caminando (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cc1df894-d3be-4951-92cf-765b78e299ca';
-- Bulgarian bag alternado balanceo lateral sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '819d4b8b-13d4-48b7-ac35-c844520593d1';
-- Bulgarian bag alternado rotacional arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '53c76e9b-42c4-4505-978c-ef83cb4a8c65';
-- Bulgarian bag alternado spin (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fcbd4742-dfb5-4ffd-b0a0-4f620009e5f3';
-- Bulgarian bag alternado spin a balanceo lateral sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '786886ee-676c-494b-952f-d545a89bce41';
-- Bulgarian bag alternado zancada hacia adelante con rotación (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9753de2d-454f-478f-a571-306847d9b28d';
-- Bulgarian bag arranque (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fa3395d3-54bf-4e12-a7e9-da50894079a7';
-- Bulgarian bag balanceo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2c6563c1-9d14-4035-977c-67e9e4936677';
-- Bulgarian bag balanceo sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9c55eeb4-1ff7-400d-adfe-1f51f94131cd';
-- Bulgarian bag dead cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a9c5e06f-b57d-4ff6-9c00-ce72da28dbf3';
-- Bulgarian bag dead sentadilla cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6a335416-e248-4804-b608-8c88e3024164';
-- Bulgarian bag rack frontal sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '58d02e8e-d08d-439c-b93f-850d200e57f2';
-- Bulgarian bag rack trasero alternado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3df6a67e-385e-42dc-addd-20d4ba9822d9';
-- Bulgarian bag rack trasero alternado subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a1fdfb40-7d86-4cdf-8615-0d0d114298c2';
-- Bulgarian bag rack trasero alternado subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e20ae80e-4c69-43e8-8de4-787be196ada3';
-- Bulgarian bag rack trasero alternado zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'dab62299-953c-4bb6-8433-1c3c6ece892d';
-- Bulgarian bag rack trasero alternado zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ef1d43b7-bd24-4397-9e5b-041fa1be77fe';
-- Bulgarian bag rack trasero alternado zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fbbab4d8-68ef-4bcd-b6a7-e5fc268f777b';
-- Bulgarian bag rack trasero marchar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b7ade0e0-8b26-42be-b1a2-7bde623cb08e';
-- Bulgarian bag rack trasero pie elevado rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e40f851f-6a28-4928-90bd-6580b6a30820';
-- Bulgarian bag rack trasero pie elevado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '67f09dc2-f9c6-4c95-ae03-472479c7972f';
-- Bulgarian bag rack trasero rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cd051622-e554-4281-82b8-a2c652d7a7ef';
-- Bulgarian bag rack trasero sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c751d1fa-d240-453b-a617-988aa3749c6b';
-- Bulgarian bag rack trasero sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '82d48711-de19-471a-8d85-5bab2c684040';
-- Bulgarian bag rack trasero sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '473593a2-fa9d-4ffc-8c9d-ef1b3e0a8006';
-- Bulgarian bag rack trasero sentadilla ciclista (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5655b0f4-3775-48a2-8ad0-ef49e50099a9';
-- Bulgarian bag rack trasero sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd24cbac5-de08-41b9-87ad-a30fc7098fb2';
-- Bulgarian bag rack trasero sentadilla cosaca con cambio bajo sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8c0a0d89-f1d3-4307-837a-6fbe085a48ef';
-- Bulgarian bag rack trasero subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '32b496da-e5da-4dd9-9be3-7f34f7ae33f5';
-- Bulgarian bag rack trasero subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '287703e6-e751-42f8-87bb-575544a4b5e7';
-- Bulgarian bag rack trasero zancada caminando (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '78c557d5-a2d1-4415-b8ac-bdf4b0547765';
-- Bulgarian bag rack trasero zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '84f078d5-92d7-486e-a831-232c44a4c494';
-- Bulgarian bag rack trasero zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6aaa5405-9cf5-4ab4-bd38-995674f92a47';
-- Bulgarian bag rack trasero zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd92ef326-992d-40fa-9387-9369ea476a77';
-- Bulgarian bag rack trasero zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e7071b48-bfe2-43d3-9aef-68713caadc42';
-- Bulgarian bag side a balanceo lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4ea71ed8-f669-4476-9716-616b85bf6e71';
-- Bulgarian bag sobre la cabeza marchar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '55667de2-2cab-4bb7-af71-2f3c49f0656a';
-- Bulgarian bag spin (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1c303907-d7e8-497e-8554-3ab22dfbe9da';
-- Bulgarian bag swipe (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '470c1539-214d-4a11-8bfc-0d56c9e44538';
-- Bulgarian bag thruster (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '767cbc71-8f8a-4d41-b22c-b7618552336c';
-- Cable abducción de cadera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b537f7ed-d2eb-4a76-9508-b7dcdd49e16e';
-- Cable aducción de cadera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7fdc0820-0d1d-4386-b596-c51e32693b65';
-- Cable arrodillado crunch (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a2f93986-6926-44e7-9d21-977a1decd819';
-- Cable arrodillado jalón a la cara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c9e439c4-a14a-402c-842d-96f4eb07e03f';
-- Cable arrodillado jalón through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '734daa4f-ace9-459a-82b6-8463fe88ea3c';
-- Cable arrodillado pallof press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f290aae1-8b29-4158-967f-0845a23918f6';
-- Cable de pie una pierna hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e16f0232-0fff-47c4-8023-2676fbcbd6fd';
-- Cable fire hydrant (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '47d9acb2-bb27-4bfe-9717-f047be5cfa8f';
-- Cable glute patada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7a67a635-73b3-495d-a39e-25dd6111e47f';
-- Cable guillotine curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f5c00ccf-c614-4505-97c2-dab6c5e7bc39';
-- Cable hip rotación (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0b9e8dee-f623-429e-aaef-8e779bcb3686';
-- Cable inverso crunch (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a929eecf-4b2e-4c42-8e7d-1a97172a5444';
-- Cable inverso grip jalón al pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1ee34f73-45d2-454d-9068-7dbf2eb9c242';
-- Cable isometric sentadilla búlgara pallof press (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '4bcdf411-cf36-427d-b5af-d679b890351e';
-- Cable jalón a la cara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4740cc45-4461-484d-9c21-1a1b8eee6f0c';
-- Cable jalón through (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '93368c71-d358-4089-b903-dc4cd1b77e94';
-- Cable knee flotación quadruped fire hydrant (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c9216303-07ed-49f1-bc31-c8aa8c99c520';
-- Cable media rodilla en suelo jalón a la cara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f363fda5-27cf-4def-91bd-013b59af39cd';
-- Cable media rodilla en suelo pallof press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1f471d93-e270-464c-8b71-ee174310a371';
-- Cable pallof press (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e367fb5b-d035-4761-973b-b49695b15e70';
-- Cable prone bench hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7bb7f8fd-2603-430d-a071-0f5efcf94a79';
-- Cable prone bench una pierna hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0630d1d0-f686-443e-b9ab-2d7eca843e05';
-- Cable prone hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5bb3cbfd-4a06-47cf-9247-a622168ef142';
-- Cable prone una pierna hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5d8320db-afff-422f-86be-c6b38abfc17c';
-- Cable quadruped abducción de cadera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f3b05d59-bc1c-488c-b415-51c9e7fe9938';
-- Cable rope arrodillado high a low corte (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4dc57964-3a11-4ca1-a3d1-187e9cd07718';
-- Cable rope arrodillado low a high corte (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c610717b-d702-461a-86a6-f91d09cebee8';
-- Cable rope arrodillado sobre la cabeza tricep extensión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9f800f64-d4a4-48ca-8895-2c3471f2200e';
-- Cable rope arrodillado tricep pushdown (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f8e9dcd7-63c4-4e6b-b0f1-ffc29d6e4ce2';
-- Cable rope banco declinado skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ef893823-59c7-4b21-8076-e90ef07177ed';
-- Cable rope banco inclinado skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5b9df0d3-5b19-4b52-abf8-528d155e67e4';
-- Cable rope banco inclinado tricep pushdown (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2d4596ef-0728-4b51-93a7-2ad53649bb4b';
-- Cable rope curl martillo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '05f3b3f4-d8b7-47c9-9783-4d1fed30772f';
-- Cable rope floor skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1cd337f7-9aa7-4617-99e2-428dd87f7e61';
-- Cable rope isometric sentadilla búlgara high a low corte (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '1de93787-dcc4-42cc-b7fb-135e708b562b';
-- Cable rope isometric sentadilla búlgara low a high corte (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '15a173ca-f749-4ec8-8707-94a71bb864b8';
-- Cable rope isometric sentadilla búlgara rotación (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '25d93c34-388d-4d36-b88d-75c81eca7395';
-- Cable rope media rodilla en suelo high a low corte (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'aa8053e2-6b86-46ac-a250-926d9ea6376f';
-- Cable rope media rodilla en suelo low a high corte (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '411ff3d9-bf65-4751-a32d-f8c49f47030d';
-- Cable rope media rodilla en suelo rotación (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '07564334-6522-44ea-b4e9-c66408f78005';
-- Cable rope pullover (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7aad08f7-d74e-4c2c-ae88-a5d2c0fc6a7b';
-- Cable rope skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b6b6e0d9-f181-4619-ae57-313ce538e5ac';
-- Cable rope sobre la cabeza tricep extensión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'faf0e1ac-bcf6-441c-9297-3f9be49219a9';
-- Cable rope staggered stance high a low corte (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '350f8f23-22ab-4a67-b513-822a5d1f5c04';
-- Cable rope staggered stance low a high corte (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd1b91bfe-dcaf-456a-aef7-ab5e8d1e2c6d';
-- Cable rope tricep pushdown (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a87715f4-c999-4c1f-b35f-4e2ef4daf431';
-- Cable sentado crunch (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c6027e76-bd08-4a9b-9e90-24f1cf995928';
-- Cable sentado jalón a la cara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '90d3a99b-e040-426f-bf90-ee8cdb89bb82';
-- Cable sentado tibialis raise (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c6c65d34-d303-4945-a03d-8c0f8fb86c8e';
-- Cable sentado una pierna tibialis raise (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '09c2b94a-fd45-4417-a387-791023722dbb';
-- Cable straight bar arrastre curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '99b0d907-c393-4f34-a7f3-6c4b530b8b95';
-- Cable straight bar arrodillado tricep pushdown (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2ac97174-bb35-456d-b6ad-02e36dcbe571';
-- Cable straight bar banco declinado skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c9634bf6-bbcf-470e-9e20-2e7079e9d19a';
-- Cable straight bar banco inclinado skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cd265bfc-513c-4592-8ec6-69fd3d822e5b';
-- Cable straight bar banco inclinado tricep pushdown (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5f3a485d-2d87-4d0e-9407-9802bf3f35c7';
-- Cable straight bar curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2023725a-1848-4f14-b2d0-320567e811c9';
-- Cable straight bar curl spider (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c17cefe2-7c3c-428f-8010-91cf24ecc7f3';
-- Cable straight bar elevación frontal (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a28ea058-a4c9-41a9-83d3-b9aa1d434e99';
-- Cable straight bar floor skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b7740c78-6c2c-4bcd-8ec5-e8b8fc77db04';
-- Cable straight bar high curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a2f4542c-d1c6-4831-ae77-59a43150140c';
-- Cable straight bar inverso grip curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fe6bfc8f-d226-492e-b0bf-d0467e204b0b';
-- Cable straight bar inverso grip elevación frontal (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a1403e7b-b1d7-4b22-82bf-6fd200be88cf';
-- Cable straight bar inverso grip tricep pushdown (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f99686d6-abad-42bf-8de3-a8b6ce477f1f';
-- Cable straight bar pullover (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fcde3fdd-67ca-4df4-93f0-278d0806bc99';
-- Cable straight bar sentado curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '52d82541-df0c-4988-8449-d6ce58c7ec53';
-- Cable straight bar skull crusher (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8827e6f9-3309-4a85-a2b9-006b2c287402';
-- Cable straight bar tricep pushdown (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e557fccf-a9ed-4821-bef0-d57e19ff37f7';
-- Cable supine curl de bíceps (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '86c8fa7c-d3d5-4f3b-bcd1-9a2f9cb297d6';
-- Cable una pierna de pie rodilla flexionada hip external rotación (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2e0bfc24-d5f6-4c70-8070-1ae968df5ca6';
-- Cable v grip jalón al pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '73ccd60e-c94e-45ff-b683-27f84b7be7d1';
-- Cable v grip sentado floor jalón al pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c196e1f2-3a76-4f8d-bdba-79b761d1b72f';
-- Cable v grip sentado low remo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4998d818-c4a3-4bf7-be78-06e8db62f34f';
-- Cable wide grip jalón al pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '05b8e2c7-d7ed-4015-a8db-c1a06be21576';
-- Climbing rope colgado muerto (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '3fd5fb10-9f3a-4bfc-a9ad-b97ff2afbaab';
-- Climbing rope dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '09f74cc1-9ebd-46c2-a054-2f13367392e1';
-- Climbing rope hanging elevación de piernas (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7f7708a2-5539-4221-82d4-a560d686976c';
-- Climbing rope hanging l sit (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '46313f05-de6b-4f13-a4b6-2258b89ef0d4';
-- Climbing rope hanging toes a rope (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e8e03922-a607-493c-b239-23324af2199c';
-- Climbing rope j hook escalada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '62755b5a-f9ce-48ef-9803-b317610140e4';
-- Climbing rope l sit dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1f7a759a-4c20-440f-abf5-e1b52056dd65';
-- Climbing rope l sit escalada (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '0c5c1f5e-2790-41f3-9d45-473ffc5264af';
-- Climbing rope L-sit colgado con patadas flutter (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'baa97891-0737-4a07-a1c5-3060e4845ba5';
-- Climbing rope legless escalada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3fdf04a9-029c-4138-8aea-b0ea447a8c8d';
-- Climbing rope s wrap escalada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b26038ed-122a-4b63-9b8c-fd05513b4c25';
-- Climbing rope sentado l sit dominada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3b12e820-57ea-4a54-be29-fed7ff67e510';
-- Clubbell alternado péndulo interno a gamma cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '37feea85-225f-4b4a-b102-358edbb38fe1';
-- Clubbell alternado péndulo interno a pullover interno (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b8edc3ac-267b-497e-91a4-e555b82f8d09';
-- Clubbell arrodillado gamma cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e5720213-377b-4220-95c1-0b78a950f565';
-- Clubbell arrodillado shield cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6197d42d-0bdb-4d57-bc58-0b41bf074afc';
-- Clubbell balanceo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4a6c868a-588c-4f7c-88c5-60e06a3eaf70';
-- Clubbell balanceo a alternado shoulder park sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f231a638-4e69-4fe8-8f40-81033e122817';
-- Clubbell balanceo martillo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2fab688f-e046-45bc-bb1b-57c494fb0b2e';
-- Clubbell bárbaro alternado zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a81926fe-efff-444a-a71b-3aff4cf9aa9e';
-- Clubbell bárbaro sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '27791331-020e-412f-bdf8-8d792b766b1c';
-- Clubbell bárbaro zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd027e032-e2d7-4bbc-b21d-7edae3d33374';
-- Clubbell cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '96bd07f1-bd02-416c-bf15-86a39d5d8ce9';
-- Clubbell cargada a bárbaro sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2d2b171e-3169-42d6-bdd8-5fbbb001659a';
-- Clubbell círculo externo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '32d1a542-c2ab-457e-9b8b-2e7162f07a5f';
-- Clubbell círculo interno (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '41bf6aca-60ee-4658-bb2d-a30086ec2b48';
-- Clubbell círculo interno a círculo externo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'af893a7e-aca1-407c-8acf-b6d45a87dc5b';
-- Clubbell círculo interno a shield cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0c4190fa-11bf-4974-974e-35be80d19e15';
-- Clubbell front press bandera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd254a11c-0cc2-4876-9f97-74a9f0f6bfce';
-- Clubbell gamma cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e4c0b405-920c-4fbd-8004-bb8bfd3cda30';
-- Clubbell isometric sentadilla búlgara gamma cast (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'a740f898-4f2c-4184-93d9-5a077ccc16f2';
-- Clubbell isometric sentadilla búlgara shield cast (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '22292609-9347-479e-a293-3361feebd53a';
-- Clubbell media rodilla en suelo gamma cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c08c1521-3825-4c8d-9e59-358573463f09';
-- Clubbell media rodilla en suelo shield cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '88469c72-b5e0-4617-82c7-7ecc16e47104';
-- Clubbell molino (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cf342cb7-7865-4e60-be34-040d0eeec8e2';
-- Clubbell order alternado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6c2af01d-9fde-4051-b602-57f0807a73f4';
-- Clubbell order alternado subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2020d033-4cd6-42c4-bf4a-65eaa580dc13';
-- Clubbell order alternado subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5cd84f61-f0e1-4f13-a1e3-98d764fca72e';
-- Clubbell order alternado zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b971ce88-941e-426f-8b7b-11329fde887a';
-- Clubbell order alternado zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '45ee4bd7-62b5-4df4-a1ff-97ac6d601e6c';
-- Clubbell order alternado zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '99e9adcc-fe5d-4d8e-aa7b-463fbf59f7dd';
-- Clubbell order alternado zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6f486950-4457-42e4-8812-900a905951ea';
-- Clubbell order caminata cargada (null → distance)
UPDATE public.exercises SET measurement_type = 'distance' WHERE id = '55343027-22c0-4ed2-b9be-a32613e49a39';
-- Clubbell order elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '73e78ba0-3f04-458c-bbfd-e1c64c400598';
-- Clubbell order marchar (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '479c088e-ac96-4282-9735-ad931028ce48';
-- Clubbell order pie elevado rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c6e3b154-c3b7-4d37-af07-0a157ec34f23';
-- Clubbell order pie elevado sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1f568fa4-7424-4136-a194-4d0a26461c2d';
-- Clubbell order pies elevados elevación de gemelos (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7e0f5d85-d434-4ffd-97ff-581c2217192e';
-- Clubbell order pivote sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'adb55b76-a3eb-4add-a92e-0fb358efc426';
-- Clubbell order rodilla sobre punta sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd008ffa2-74de-4c92-b6eb-2a48f974a651';
-- Clubbell order sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b9ba5c0f-d502-42e3-81fc-007014e7fa2d';
-- Clubbell order sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f2b557c3-a24a-4afc-a55e-55d9891a21b5';
-- Clubbell order sentadilla búlgara (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a0fba8a6-67d6-4986-82e2-a7f9316e1e60';
-- Clubbell order sentadilla ciclista (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '26aba7e0-eae6-4705-892d-befa2c820648';
-- Clubbell order sentadilla cosaca (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '29db8e2d-d4c6-49bf-9e01-f2236754a75d';
-- Clubbell order sentadilla cosaca con cambio bajo sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8e0d3ea2-0225-43b2-83e1-bde30465ce58';
-- Clubbell order subida al cajón (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '78e4f9b9-78b7-4ca8-b53b-1f18130b128f';
-- Clubbell order subida al cajón rusa (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4bb6d430-0aef-4619-a831-4a630d7042ab';
-- Clubbell order zancada caminando (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '609ec160-7737-4cff-8ad2-7a73037217dd';
-- Clubbell order zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '450a0d5c-e80c-4279-aabd-4dd2e56fbe85';
-- Clubbell order zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '36b5705f-4156-41d1-902d-27dedca7a5da';
-- Clubbell order zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'febf83bb-b019-495c-9b05-41be77876c26';
-- Clubbell order zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a5ba8002-f415-4833-a805-5f512a5d4da4';
-- Clubbell péndulo externo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3c4f02e1-539c-4cc0-b106-58c32ae5024c';
-- Clubbell péndulo interno (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1f6ecb6b-b699-4881-b2f7-b3811f68c905';
-- Clubbell péndulo interno a péndulo externo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '58841eb6-2d9f-4be1-b9e7-2d215aab6778';
-- Clubbell péndulo interno a pullover interno (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c7251553-e6f2-49bb-bb0e-bf92c3fef220';
-- Clubbell press antorcha (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bb471942-fbd8-49b6-a2c4-175c88dd8465';
-- Clubbell pullover (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6fc00fc1-a9e2-4dea-a8ed-3ebcf16d9c5a';
-- Clubbell shield cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'da9b2707-3b53-4583-995f-e2addbc8e340';
-- Clubbell shoulder park sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '440db368-d4e6-433c-9c22-dad701e0ea13';
-- Clubbell side a balanceo lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '941f4239-7350-4ecc-9771-0c0013c736d7';
-- Clubbell staggered stance rotacional balanceo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '83c17089-7db8-4a06-9f83-b8d2aef419df';
-- Clubbell staggered stance rotacional cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ea6db759-c742-49bc-a0f6-b8f965939e02';
-- Clubbell staggered stance rotacional cargada a zancada hacia adelante (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4c694792-b0a8-4b41-962c-603e49cf8c22';
-- Clubbell una pierna de pie rodilla flexionada gamma cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '550df0ad-8bcf-4e09-a665-afc55da11698';
-- Clubbell una pierna de pie rodilla flexionada shield cast (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '56524e27-84d6-4e94-b50c-459636df6fd9';
-- Cuerda de batalla adentro y afuera sentadilla salto ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '04cd2232-54fe-4010-9658-e6fb1bbc9f6c';
-- Cuerda de batalla adentro y afuera sentadilla salto slam explosivo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2ae52b69-521f-4e6e-b834-ef9feec2f078';
-- Cuerda de batalla alternado círculo hacia adentro (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3c6df5dc-b250-47bc-8738-d2109e4b55e0';
-- Cuerda de batalla alternado círculo hacia afuera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1d3d2c28-23ae-4368-8384-0fb4d3239633';
-- Cuerda de batalla alternado sentadilla búlgara salto ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '940b2d4c-3468-4a1f-af29-9a94ce7b3a26';
-- Cuerda de batalla alternado sentadilla búlgara salto slam explosivo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '32d4f73d-8bf2-41a0-b15d-cafe7b3a7e87';
-- Cuerda de batalla alternado sentadilla cosaca ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b1315b6c-6f21-4b8e-af08-c221a69bbd6b';
-- Cuerda de batalla alternado slam lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '256b3fc1-1000-49b4-8942-31bc82cd6bee';
-- Cuerda de batalla alternado zancada hacia atrás ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f02e334c-b4ef-4900-af43-4817e1fdc273';
-- Cuerda de batalla alternado zancada lateral ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5e285bfd-15a4-40bb-9087-3409fdcd27cc';
-- Cuerda de batalla círculo hacia adentro (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '80ae0d62-a522-469a-84c6-69aeae9688a6';
-- Cuerda de batalla círculo hacia afuera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b74102bb-9697-418a-9017-927a5a45f21d';
-- Cuerda de batalla clap (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '44940813-e188-4850-84c1-c76778b2ad24';
-- Cuerda de batalla doble wave (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f7486066-93be-4ac2-b269-910f3665f23c';
-- Cuerda de batalla giro ruso (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1738753c-f133-410f-962f-f8215063ffc1';
-- Cuerda de batalla isometric sentadilla búlgara alternado slam lateral (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '7a1ae019-5ad9-4bab-95ac-06e366290419';
-- Cuerda de batalla isometric sentadilla búlgara ola alternada (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '41f71c42-2348-4342-a925-e4b6201ee317';
-- Cuerda de batalla isometric sentadilla búlgara slam explosivo (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '50c69f16-9d04-4511-b242-dc67953615d4';
-- Cuerda de batalla ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6c4b8d05-4a4e-436b-9a1a-048c97ff14ea';
-- Cuerda de batalla pies elevados giro ruso (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8108451f-205b-470f-b993-f349db52c98a';
-- Cuerda de batalla salto de tijera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '226b80a0-c857-4af8-9c7d-79300437a27c';
-- Cuerda de batalla sentadilla cosaca con cambio bajo sentadilla ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c8b9825f-7785-4513-b9de-9bc842c87621';
-- Cuerda de batalla sentadilla salto ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ee9d7b4f-fa99-4f79-ad45-c654664ee427';
-- Cuerda de batalla sentadilla salto slam explosivo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '00c1a164-09bb-464c-ba8c-a1ae7a60035c';
-- Cuerda de batalla slam explosivo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4cc07fdc-53a8-427e-a5e0-e49ba30b4f6d';
-- Cuerda de batalla slam explosivo a Burpee (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2375428f-e3ff-4189-a6af-1bc7e20a8ccb';
-- Cuerda de batalla una pierna de pie clap (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '211d9cb8-be9f-41e3-8cb8-b1fdc615592a';
-- Cuerda de batalla una pierna de pie doble wave (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '33aced4a-639c-47b5-8b3b-a019530064c2';
-- Cuerda de batalla una pierna de pie ola alternada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '32e33056-483b-4c32-8d20-9c8c9b68fd94';
-- Cuerda de batalla una pierna de pie slam explosivo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '97461801-2d96-4744-8f01-fa82336aede0';
-- Discos deslizantes alternado flexión con extensión de brazo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f8de5143-2f23-46fe-ba40-1fca0dd09281';
-- Discos deslizantes apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0a5d86ab-eecc-43d8-873d-68c6065d8f7e';
-- Discos deslizantes arquero flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '751adb48-6c92-4b7e-8a78-f97a2e254165';
-- Discos deslizantes arrodillado alternado flexión con extensión de brazo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '921972dc-72aa-4de8-8b96-e14768194790';
-- Discos deslizantes arrodillado apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '52c05eb4-6ffa-4495-81b8-4d648544b199';
-- Discos deslizantes arrodillado flexión con extensión de brazo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'efcfae29-18d1-4570-80c0-7b0974d69678';
-- Discos deslizantes arrodillado roll-out (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a799312f-9d86-431c-9c0c-54160e473099';
-- Discos deslizantes atomic flexión (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a5586383-00f6-49bb-a302-7c10c980568b';
-- Discos deslizantes barra rack frontal zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0234a6e4-bd57-4729-90cf-117fc61678e0';
-- Discos deslizantes barra rack frontal zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1b701953-8541-4887-9f5f-db579ede98b5';
-- Discos deslizantes barra rack frontal zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8e6c7436-ea52-4bca-9db1-65a884d594da';
-- Discos deslizantes barra rack trasero zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '204f4901-b510-43d9-b916-ceb626558f4a';
-- Discos deslizantes barra rack trasero zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '63a072a0-7902-4ef6-9978-e1d1a1895df9';
-- Discos deslizantes barra rack trasero zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ff2d663e-3bea-4917-ac13-400656385609';
-- Discos deslizantes barra sobre la cabeza zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '643c93dc-0c00-433e-b7eb-65fdaf12a448';
-- Discos deslizantes barra sobre la cabeza zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd3e60818-0cbe-4087-8693-94f565a7ea33';
-- Discos deslizantes barra sobre la cabeza zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c80ea117-dece-4c8d-9ca5-ec372bfb0a68';
-- Discos deslizantes barra zercher zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bfea5217-18e4-41c9-a6cf-f5906a0eaa4f';
-- Discos deslizantes barra zercher zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '07eda257-4bc6-4194-bff0-42e5dbe1d0ac';
-- Discos deslizantes barra zercher zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '67192ad7-547c-4712-9682-1c3e48973725';
-- Discos deslizantes bulgarian bag rack trasero zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5fcc3394-6380-440b-88b8-46287660d92c';
-- Discos deslizantes bulgarian bag rack trasero zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '710a0e84-daac-4384-930f-df5188d7f2fd';
-- Discos deslizantes bulgarian bag rack trasero zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f338c52b-2370-4b29-987e-b4b8f53b96c9';
-- Discos deslizantes clubbell order zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5259f116-1256-4ab3-8726-9a4205089a78';
-- Discos deslizantes clubbell order zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd92c2298-61e2-46d4-9309-aca659c9dfb3';
-- Discos deslizantes clubbell order zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a524613a-a381-4715-a449-1b96345a3bd5';
-- Discos deslizantes de pie roll-out (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a80965f1-fa73-4bdb-82be-08d78b4568fe';
-- Discos deslizantes disco sobre la cabeza zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fa2682ce-4742-487c-b11e-64b18916065c';
-- Discos deslizantes disco sobre la cabeza zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '930bccf5-247b-484f-af1b-8ebcc22da572';
-- Discos deslizantes disco sobre la cabeza zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ec9fbf85-4fa3-4d10-95a6-44b1a26c3061';
-- Discos deslizantes doble clubbell order zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7ce385a9-ed40-47a9-b0ba-bb10b2ea8944';
-- Discos deslizantes doble clubbell order zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f8ccf6a3-aa06-40a8-a7bc-853f10d53d00';
-- Discos deslizantes doble clubbell order zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4709ee9d-70eb-4740-9cef-08074f252659';
-- Discos deslizantes doble kettlebell bottoms up rack frontal zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '35ac0d9e-daf9-4aab-b25e-da9e015af218';
-- Discos deslizantes doble kettlebell bottoms up rack frontal zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b2de0ecf-58d8-40b2-9275-975e8e196067';
-- Discos deslizantes doble kettlebell bottoms up rack frontal zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f090cd09-02e0-4bb6-be48-66ccb188263d';
-- Discos deslizantes doble kettlebell bottoms up sobre la cabeza zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cf2b7c5d-2aab-44d7-8551-f28b21c08197';
-- Discos deslizantes doble kettlebell bottoms up sobre la cabeza zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ca6d47bf-cb1a-4167-bace-2ab5d6d1cce7';
-- Discos deslizantes doble kettlebell bottoms up sobre la cabeza zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '00201704-4d13-4e74-8e3f-d815f67d56a2';
-- Discos deslizantes doble kettlebell maletín zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '32d5f2ba-f165-421f-9060-b513612c3de0';
-- Discos deslizantes doble kettlebell maletín zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '29ad26cb-1a50-44c0-99f4-e9dffefd97ae';
-- Discos deslizantes doble kettlebell maletín zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4787417f-cf1d-4257-9e07-5a1c75867317';
-- Discos deslizantes doble kettlebell rack frontal zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '56739a95-b4ed-4a87-9d5c-13b04086a5d9';
-- Discos deslizantes doble kettlebell rack frontal zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3182b32d-c0a0-481d-b3bc-8e5ff0180867';
-- Discos deslizantes doble kettlebell rack frontal zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f55c4965-d336-4235-bd62-4ca1f9a8a88a';
-- Discos deslizantes doble kettlebell sobre la cabeza zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd524d688-e690-46a9-8ff5-75d614b235f8';
-- Discos deslizantes doble kettlebell sobre la cabeza zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a838dfba-d2fa-43d5-9327-039eb3bf7d4b';
-- Discos deslizantes doble kettlebell sobre la cabeza zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7598ff4b-dc4b-4b1d-9877-d506775f48a2';
-- Discos deslizantes escalador (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4d572fa9-65f1-4ba0-b9f4-1676bd9429af';
-- Discos deslizantes excéntrico hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e7af7901-e563-4dc8-94c0-20061d329786';
-- Discos deslizantes flexión con extensión de brazo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8150164f-55d1-475f-935f-3d23e5e75d8a';
-- Discos deslizantes hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c18a9511-d00f-4ab8-b342-c8f3120ac829';
-- Discos deslizantes kettlebell goblet zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5536a9e3-5d93-4252-a997-5c1f1f6ac020';
-- Discos deslizantes kettlebell goblet zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c41df15c-5e77-418e-9f43-e4ea4db52cfe';
-- Discos deslizantes kettlebell goblet zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '29b8bab8-297e-4768-b411-69d685968d27';
-- Discos deslizantes kettlebell horn grip zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'fb43d6e7-5901-4eed-8f72-2ed575e93bad';
-- Discos deslizantes kettlebell horn grip zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '25b062b7-0f4e-4f38-9286-1c99159f93fe';
-- Discos deslizantes kettlebell horn grip zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '266ccae6-7cc2-46ff-8397-5fa47e8d8360';
-- Discos deslizantes landmine goblet zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'baeb8279-c785-42f4-9b37-0b62b13c137e';
-- Discos deslizantes landmine goblet zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3bf9bf84-bb09-4cef-9bdd-6643614e5053';
-- Discos deslizantes landmine goblet zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '70c41122-dbdc-400b-a70d-87a51770ccce';
-- Discos deslizantes landmine low hold zancada lateral (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '1e16a90c-8407-4a2d-9f52-30e97ed579da';
-- Discos deslizantes landmine shoulder contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a8f25f79-94c7-4e2b-bc1f-70986fe8266c';
-- Discos deslizantes macebell order zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8adaee8c-e576-4605-82f0-ee1576aa1ecd';
-- Discos deslizantes macebell order zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cdc33b86-2e54-4675-9dc9-bb4930f359bb';
-- Discos deslizantes macebell order zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3a537665-a7bd-46d1-89e7-5be598eeed60';
-- Discos deslizantes mancuerna goblet zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a0d7cd60-6538-4029-a209-5ba10979d5fc';
-- Discos deslizantes mancuerna goblet zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a5cf9220-2775-4a2c-8e3f-d8b97c12305f';
-- Discos deslizantes mancuerna goblet zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '853aa8a0-f322-454e-b031-cc8d12b460f7';
-- Discos deslizantes mancuerna una mano low hold contralateral zancada lateral (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = 'e47e56b4-f0a4-46dc-9772-10b6c64c6016';
-- Discos deslizantes mancuerna una mano maletín contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a483af08-db69-49e5-96eb-592b72e4d190';
-- Discos deslizantes mancuerna una mano maletín contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a52ef43b-4c1d-4911-86de-6abcbb822fff';
-- Discos deslizantes mancuerna una mano maletín ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '338fff5a-4098-4e2e-b2fe-1658a7406448';
-- Discos deslizantes mancuerna una mano maletín ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'dd2606bc-1352-4f44-8ba3-902a3cc86764';
-- Discos deslizantes mancuerna una mano rack frontal contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'aac1a725-6115-4b94-9916-38d5dd82d219';
-- Discos deslizantes mancuerna una mano rack frontal contralateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c62e8fe5-0dfa-4f5f-8d7d-e64241b27a44';
-- Discos deslizantes mancuerna una mano rack frontal contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0041329b-b08f-41d6-ae6a-5b4e09932d20';
-- Discos deslizantes mancuerna una mano rack frontal ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f920e0c6-6f51-4d4c-a343-2f832744a5fd';
-- Discos deslizantes mancuerna una mano rack frontal ipsilateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '95fa3b6b-7fa3-44c3-9fe5-3973db4e6c7a';
-- Discos deslizantes mancuerna una mano rack frontal ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b062f6ad-8075-4a09-807b-1fa8d21dbdd8';
-- Discos deslizantes mancuerna una mano sobre la cabeza contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '55c7bd19-c9b4-41ce-a9f3-04813bc5e317';
-- Discos deslizantes mancuerna una mano sobre la cabeza contralateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8f376819-7d70-427e-96ee-2489e7a1f140';
-- Discos deslizantes mancuerna una mano sobre la cabeza contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c020c350-c7f8-4df6-806b-89a1c24f5bc2';
-- Discos deslizantes mancuerna una mano sobre la cabeza ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3ae01144-dd09-4a8e-b36c-771cd75943a0';
-- Discos deslizantes mancuerna una mano sobre la cabeza ipsilateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bc5ab7cc-1f8e-4845-8b95-79194311e0e3';
-- Discos deslizantes mancuerna una mano sobre la cabeza ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3013a904-37d5-4679-a5ab-a72663327d22';
-- Discos deslizantes mancuernas maletín zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7b9be2b1-d9e4-4ae8-81d5-f5e3ad9c5ad6';
-- Discos deslizantes mancuernas maletín zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e7ea6d61-f0ff-4787-95ea-95300865fa43';
-- Discos deslizantes mancuernas maletín zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cc426595-723b-45b0-9975-ace23384726b';
-- Discos deslizantes mancuernas rack frontal zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7041241b-f805-447b-80cc-e4014d4b74b6';
-- Discos deslizantes mancuernas rack frontal zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7871a64e-2134-4c22-8b1d-7414ecc33b0d';
-- Discos deslizantes mancuernas rack frontal zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '10093c10-c84f-453f-8ca3-cd72474da54f';
-- Discos deslizantes mancuernas sobre la cabeza zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd11053e3-b4e5-4366-9e52-9c0dbc22b2b8';
-- Discos deslizantes mancuernas sobre la cabeza zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a8803129-8f21-46aa-ac9b-90f1a6ee7307';
-- Discos deslizantes mancuernas sobre la cabeza zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '37d16485-7aac-4c57-a7cd-ba33c71e7b70';
-- Discos deslizantes paralelas escalador (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4ef55111-4f45-4220-ad84-d559f7489ff5';
-- Discos deslizantes paralelas rodillas al pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '53c7351a-cfbe-435b-9ecc-0e65131756bd';
-- Discos deslizantes pike (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '80aadbe0-47a6-4dd0-90df-faf7aa94a1da';
-- Discos deslizantes plancha jack (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '95486d8e-e9e6-45b7-926f-b7fec4058377';
-- Discos deslizantes rodillas al pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '34e143c0-1298-49ff-9894-1bff3de160aa';
-- Discos deslizantes sandbag rack frontal zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9da363eb-2bbc-42e6-b6c8-b6a01ab174db';
-- Discos deslizantes sandbag rack frontal zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'f39174fd-0d5b-4927-a1aa-028d1ef66d33';
-- Discos deslizantes sandbag rack frontal zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5c8d4f47-c349-4173-abea-ce4252c82cf7';
-- Discos deslizantes sandbag rack trasero zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '1d1a6419-08c0-49e9-b83c-7d0612a14f4b';
-- Discos deslizantes sandbag rack trasero zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8d629204-c139-40a0-b8a4-b5ddac87e7e2';
-- Discos deslizantes sandbag rack trasero zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e75ad820-c9e6-4f14-b1a9-3c0d9bfc8ab0';
-- Discos deslizantes sierra del cuerpo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '43911e49-a7e2-4f72-b9ed-70ee908adf3c';
-- Discos deslizantes suspensión zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a9344300-8011-4bea-b10a-3672f03f8333';
-- Discos deslizantes suspensión zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'eea900e2-96e1-4380-ae6b-db237f064b97';
-- Discos deslizantes suspensión zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '25837ef2-024d-49b0-93e8-e29f1ba668b0';
-- Discos deslizantes una mano clubbell order contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b175052c-966e-4042-a5db-7d472294734f';
-- Discos deslizantes una mano clubbell order contralateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '91c6ed14-178a-4c64-b875-1620e7188586';
-- Discos deslizantes una mano clubbell order contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2a126655-2d25-4813-9b3e-1c21eb044ad0';
-- Discos deslizantes una mano clubbell order ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '211b363e-6936-4ef1-949c-58674c7e9d58';
-- Discos deslizantes una mano clubbell order ipsilateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ad5293f2-36f7-4a26-b41f-6a46d657de04';
-- Discos deslizantes una mano clubbell order ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '70f73b39-9b3a-4f32-b46d-7e4b123748bf';
-- Discos deslizantes una mano kettlebell bottoms up rack frontal contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8afdb427-866e-4316-a398-6d50185c47f9';
-- Discos deslizantes una mano kettlebell bottoms up rack frontal contralateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3251626c-9df2-4e40-ac5d-3af6a1957a23';
-- Discos deslizantes una mano kettlebell bottoms up rack frontal contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '5784c2cf-18d8-46f0-9c32-646364dfe58c';
-- Discos deslizantes una mano kettlebell bottoms up rack frontal ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '54330259-5904-412e-bf49-424460f70a20';
-- Discos deslizantes una mano kettlebell bottoms up rack frontal ipsilateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '51ffed47-191b-435b-aa59-67b2817e1896';
-- Discos deslizantes una mano kettlebell bottoms up rack frontal ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c7186d11-ff43-4108-b7de-1fac0698385e';
-- Discos deslizantes una mano kettlebell bottoms up sobre la cabeza contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e6e25602-7ada-4346-9b9a-2bef633a3dc2';
-- Discos deslizantes una mano kettlebell bottoms up sobre la cabeza contralateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c657841a-2fb7-43ec-9590-f9ba0e903f3f';
-- Discos deslizantes una mano kettlebell bottoms up sobre la cabeza contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '9eec0664-e2a9-4856-95cb-3dfbeb25806c';
-- Discos deslizantes una mano kettlebell bottoms up sobre la cabeza ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '0df7b873-4132-464a-b693-9f5c483c46d8';
-- Discos deslizantes una mano kettlebell bottoms up sobre la cabeza ipsilateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '85ed5a29-614b-4e62-bc1a-9e75da68fa69';
-- Discos deslizantes una mano kettlebell bottoms up sobre la cabeza ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a17f2de5-fd35-4936-8335-ed935096be15';
-- Discos deslizantes una mano kettlebell low hold contralateral zancada lateral (null → time)
UPDATE public.exercises SET measurement_type = 'time' WHERE id = '1f9e9eca-9f56-4f57-addd-66e020216763';
-- Discos deslizantes una mano kettlebell maletín contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '42f8f451-9adf-418e-9132-55d771cf0d52';
-- Discos deslizantes una mano kettlebell maletín contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'becf63a8-f7fb-41f1-a1cb-dcefcb575680';
-- Discos deslizantes una mano kettlebell maletín ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a61bde29-a07e-410c-a3ee-1dec9ec025eb';
-- Discos deslizantes una mano kettlebell maletín ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '02990cb5-df42-49ba-966f-8a514058948d';
-- Discos deslizantes una mano kettlebell rack frontal contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2f140768-1f1c-4799-bdba-115e4ae45098';
-- Discos deslizantes una mano kettlebell rack frontal contralateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8dd10a52-9801-4440-8a46-caba3bca2d06';
-- Discos deslizantes una mano kettlebell rack frontal contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'bffb8a04-6762-4013-a1a7-32546ca1ca16';
-- Discos deslizantes una mano kettlebell rack frontal ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '31bfe2b8-3ec2-4383-8700-8549720c4f53';
-- Discos deslizantes una mano kettlebell rack frontal ipsilateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2d790d84-828b-473f-8ac5-f465c8c5d9b3';
-- Discos deslizantes una mano kettlebell rack frontal ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8fe3a85d-b270-474a-8aa5-fa2dd69758ac';
-- Discos deslizantes una mano kettlebell sobre la cabeza contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '31527654-21da-4743-9a69-ee4c3c8d1d4a';
-- Discos deslizantes una mano kettlebell sobre la cabeza contralateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7e0a750c-d55c-4c60-84e1-2945c3d74971';
-- Discos deslizantes una mano kettlebell sobre la cabeza contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '8023badf-090d-4fc2-8905-43e3b402079d';
-- Discos deslizantes una mano kettlebell sobre la cabeza ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ad466c30-4c42-4b14-bce3-e9dfc5e20a42';
-- Discos deslizantes una mano kettlebell sobre la cabeza ipsilateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b8f7e12d-7456-4058-b0a8-20721fde6cc8';
-- Discos deslizantes una mano kettlebell sobre la cabeza ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c203a691-c8c1-4c23-9cef-61900354213f';
-- Discos deslizantes una mano landmine maletín contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'af348f28-3c5f-41eb-8c14-5833cf69e35e';
-- Discos deslizantes una mano landmine maletín ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '123897b3-5828-4ffb-95c0-b6f58f2d36fa';
-- Discos deslizantes una mano landmine rack frontal contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cd530efb-66fa-4b0a-b268-bea004b1a904';
-- Discos deslizantes una mano landmine rack frontal ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '342383bd-d3a8-4066-b566-98184a5ee321';
-- Discos deslizantes una mano landmine sobre la cabeza contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '4e23e512-ac59-465e-a5b4-633477562e27';
-- Discos deslizantes una mano landmine sobre la cabeza ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e724af69-404e-4d7d-9f03-2e2c222210d7';
-- Discos deslizantes una mano macebell order contralateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ebf11b35-e1cb-4879-9521-d9b3a707b794';
-- Discos deslizantes una mano macebell order contralateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'aa0e4e93-acce-48ba-bca5-d27fe3caea5b';
-- Discos deslizantes una mano macebell order contralateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'cc35dbc7-f3ea-4ff3-86f0-e6c152d435e8';
-- Discos deslizantes una mano macebell order ipsilateral zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2e7f592e-8963-4292-afa2-17e956a36233';
-- Discos deslizantes una mano macebell order ipsilateral zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2d6ec542-b39d-470f-8319-2b8dd2e38cec';
-- Discos deslizantes una mano macebell order ipsilateral zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'ee6049ff-98ee-4cde-918f-a1d70520ec61';
-- Discos deslizantes una pierna excéntrico hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '2bab410b-347d-46f4-8984-86ea589f252a';
-- Discos deslizantes una pierna hamstring curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '6938a788-760e-4b1c-aef9-9364bf16cb8e';
-- Discos deslizantes wide escalador (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd7461b8d-29af-4ea8-aae3-b7fe32412690';
-- Discos deslizantes zancada hacia atrás (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c91c6686-a5a2-4e16-a252-b85e367f711e';
-- Discos deslizantes zancada lateral (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '36f40b48-7898-469d-a2bf-4ea436501c19';
-- Discos deslizantes zancada reverencia (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '018a3fe2-f5b2-470e-b6f2-0fdca9a5ceaf';
-- Doble cable apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a7dca315-2c33-4b40-b8eb-df001905d75b';
-- Doble cable banco declinado apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '197a2ec7-51fa-4cc5-8d10-f1b73a8c25ce';
-- Doble cable banco inclinado apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'e54ff082-4757-4be8-aacd-174a227550f5';
-- Doble cable bayesian curl (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'b0c888aa-00bb-4814-9f55-44c5873a62cc';
-- Doble cable high a low apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '7f35325e-41c8-4e7f-9ae6-33099ec75360';
-- Doble cable low a high apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'a2dd87e2-bb1e-4020-bfa6-ba9d73485a61';
-- Doble cable sentado apertura de pecho (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3f21e051-46fe-4b45-8902-635347a67d94';
-- Doble clubbell asynchronous molino (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '06db1b98-6c1f-47e6-827e-04c437c1ddc2';
-- Doble clubbell balanceo martillo (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'd4c2cdd5-a1e9-4813-a3ac-2e524ea227cd';
-- Doble clubbell bárbaro sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '3f55773f-888d-48d8-96fa-f2326845e341';
-- Doble clubbell cargada (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '283eb952-925c-4c2e-bcc0-0a61e77ab870';
-- Doble clubbell cargada a shoulder park sentadilla (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c157eca7-e005-450e-82ef-2b763f296680';
-- Doble clubbell front press bandera (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '062d387e-b9f9-41bf-aa15-9b6dbeb70e1b';
-- Doble clubbell media rodilla en suelo iron cross (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '153ccbda-c4b1-42d1-9af3-83553636224c';
-- Double clubbell inside circle (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = '06dbf712-d782-4840-bc91-8c52a0d7f1c5';
-- Double clubbell inside circle to outside circle (null → reps_weight)
UPDATE public.exercises SET measurement_type = 'reps_weight' WHERE id = 'c0c47705-0f4c-49ae-89ce-42b149f68b88';

COMMIT;
