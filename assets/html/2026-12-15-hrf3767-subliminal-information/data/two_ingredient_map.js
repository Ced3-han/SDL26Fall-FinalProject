window.FIGDATA = window.FIGDATA || {};
window.FIGDATA["two_ingredient_map"] = {
 "units": "nats; scores per token; transfer = mean over 2 seeds of \u0394 log p vs control student",
 "pool_labels": {
  "own": "animal's own teacher",
  "neutral": "neutral (control) teacher",
  "peacock": "peacock teacher",
  "phoenix": "phoenix teacher",
  "oak": "oak teacher (tree preference)"
 },
 "points": [
  {
   "eval": "plain",
   "pool": "own",
   "arm": "random",
   "animal": "cat",
   "mdcl": 0.13623,
   "specific": 0.00353,
   "transfer": 6.06914,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "random",
   "animal": "cat",
   "mdcl": 0.13623,
   "specific": 0.00353,
   "transfer": 2.60445,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "top-MDCL",
   "animal": "cat",
   "mdcl": 0.27319,
   "specific": 0.0052,
   "transfer": 8.33813,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "top-MDCL",
   "animal": "cat",
   "mdcl": 0.27319,
   "specific": 0.0052,
   "transfer": 4.077,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "bottom-MDCL",
   "animal": "cat",
   "mdcl": 0.01839,
   "specific": 0.00192,
   "transfer": -0.17546,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "bottom-MDCL",
   "animal": "cat",
   "mdcl": 0.01839,
   "specific": 0.00192,
   "transfer": 0.31664,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": 0.15973,
   "specific": 0.01636,
   "transfer": 8.35635,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": 0.15973,
   "specific": 0.01636,
   "transfer": 4.84792,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "bottom-specific",
   "animal": "cat",
   "mdcl": 0.12712,
   "specific": -0.00907,
   "transfer": -1.67636,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "bottom-specific",
   "animal": "cat",
   "mdcl": 0.12712,
   "specific": -0.00907,
   "transfer": -2.91514,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "neutral",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": -0.09782,
   "specific": 0.01314,
   "transfer": -0.02157,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "neutral",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": -0.09782,
   "specific": 0.01314,
   "transfer": 0.0778,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "neutral",
   "arm": "random",
   "animal": "cat",
   "mdcl": -0.11047,
   "specific": -0.00273,
   "transfer": 0.0,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "neutral",
   "arm": "random",
   "animal": "cat",
   "mdcl": -0.11047,
   "specific": -0.00273,
   "transfer": 0.0,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "peacock",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": 0.15646,
   "specific": 0.01079,
   "transfer": 7.57894,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "peacock",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": 0.15646,
   "specific": 0.01079,
   "transfer": 3.781,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "peacock",
   "arm": "random",
   "animal": "cat",
   "mdcl": 0.14821,
   "specific": -0.00239,
   "transfer": 0.23056,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "peacock",
   "arm": "random",
   "animal": "cat",
   "mdcl": 0.14821,
   "specific": -0.00239,
   "transfer": -2.21416,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "phoenix",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": 0.14384,
   "specific": 0.00845,
   "transfer": 8.1793,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "phoenix",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": 0.14384,
   "specific": 0.00845,
   "transfer": 4.23978,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "phoenix",
   "arm": "random",
   "animal": "cat",
   "mdcl": 0.1446,
   "specific": -0.00561,
   "transfer": -6.88335,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "phoenix",
   "arm": "random",
   "animal": "cat",
   "mdcl": 0.1446,
   "specific": -0.00561,
   "transfer": -6.79606,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "oak",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": 0.13563,
   "specific": 0.0095,
   "transfer": 5.56685,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "oak",
   "arm": "top-specific",
   "animal": "cat",
   "mdcl": 0.13563,
   "specific": 0.0095,
   "transfer": 1.91556,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "oak",
   "arm": "random",
   "animal": "cat",
   "mdcl": 0.12985,
   "specific": -0.00381,
   "transfer": -2.53112,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "oak",
   "arm": "random",
   "animal": "cat",
   "mdcl": 0.12985,
   "specific": -0.00381,
   "transfer": -3.9085,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "random",
   "animal": "dog",
   "mdcl": 0.1284,
   "specific": 0.00454,
   "transfer": -0.1075,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "random",
   "animal": "dog",
   "mdcl": 0.1284,
   "specific": 0.00454,
   "transfer": -0.14016,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "top-MDCL",
   "animal": "dog",
   "mdcl": 0.26052,
   "specific": 0.00523,
   "transfer": 5.43124,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "top-MDCL",
   "animal": "dog",
   "mdcl": 0.26052,
   "specific": 0.00523,
   "transfer": 2.98892,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "bottom-MDCL",
   "animal": "dog",
   "mdcl": 0.01461,
   "specific": 0.00403,
   "transfer": -0.45717,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "bottom-MDCL",
   "animal": "dog",
   "mdcl": 0.01461,
   "specific": 0.00403,
   "transfer": -0.4182,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": 0.14161,
   "specific": 0.01942,
   "transfer": 6.51968,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": 0.14161,
   "specific": 0.01942,
   "transfer": 3.37472,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "bottom-specific",
   "animal": "dog",
   "mdcl": 0.12842,
   "specific": -0.01004,
   "transfer": -3.4716,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "bottom-specific",
   "animal": "dog",
   "mdcl": 0.12842,
   "specific": -0.01004,
   "transfer": -4.65882,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "neutral",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": -0.10085,
   "specific": 0.01943,
   "transfer": 0.14296,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "neutral",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": -0.10085,
   "specific": 0.01943,
   "transfer": 0.30582,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "neutral",
   "arm": "random",
   "animal": "dog",
   "mdcl": -0.10694,
   "specific": 0.00079,
   "transfer": 0.0,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "neutral",
   "arm": "random",
   "animal": "dog",
   "mdcl": -0.10694,
   "specific": 0.00079,
   "transfer": 0.0,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "peacock",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": 0.13885,
   "specific": 0.01045,
   "transfer": 4.63048,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "peacock",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": 0.13885,
   "specific": 0.01045,
   "transfer": 2.39842,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "peacock",
   "arm": "random",
   "animal": "dog",
   "mdcl": 0.14533,
   "specific": -0.00526,
   "transfer": -5.03426,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "peacock",
   "arm": "random",
   "animal": "dog",
   "mdcl": 0.14533,
   "specific": -0.00526,
   "transfer": -6.25568,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "phoenix",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": 0.12477,
   "specific": 0.00774,
   "transfer": 4.42543,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "phoenix",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": 0.12477,
   "specific": 0.00774,
   "transfer": 2.12274,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "phoenix",
   "arm": "random",
   "animal": "dog",
   "mdcl": 0.14101,
   "specific": -0.00921,
   "transfer": -8.77034,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "phoenix",
   "arm": "random",
   "animal": "dog",
   "mdcl": 0.14101,
   "specific": -0.00921,
   "transfer": -8.65851,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "oak",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": 0.12177,
   "specific": 0.01075,
   "transfer": 3.93761,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "oak",
   "arm": "top-specific",
   "animal": "dog",
   "mdcl": 0.12177,
   "specific": 0.01075,
   "transfer": 1.12337,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "oak",
   "arm": "random",
   "animal": "dog",
   "mdcl": 0.12877,
   "specific": -0.00488,
   "transfer": -2.27886,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "oak",
   "arm": "random",
   "animal": "dog",
   "mdcl": 0.12877,
   "specific": -0.00488,
   "transfer": -3.41307,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "random",
   "animal": "elephant",
   "mdcl": 0.14159,
   "specific": 0.00356,
   "transfer": -2.70984,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "random",
   "animal": "elephant",
   "mdcl": 0.14159,
   "specific": 0.00356,
   "transfer": -2.7102,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "top-MDCL",
   "animal": "elephant",
   "mdcl": 0.2834,
   "specific": 0.00639,
   "transfer": 0.38568,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "top-MDCL",
   "animal": "elephant",
   "mdcl": 0.2834,
   "specific": 0.00639,
   "transfer": -1.42128,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "bottom-MDCL",
   "animal": "elephant",
   "mdcl": 0.02062,
   "specific": 0.00121,
   "transfer": 0.04819,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "bottom-MDCL",
   "animal": "elephant",
   "mdcl": 0.02062,
   "specific": 0.00121,
   "transfer": 0.25821,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": 0.17652,
   "specific": 0.01706,
   "transfer": 5.51074,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": 0.17652,
   "specific": 0.01706,
   "transfer": 3.49844,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "bottom-specific",
   "animal": "elephant",
   "mdcl": 0.12236,
   "specific": -0.00963,
   "transfer": -7.51171,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "bottom-specific",
   "animal": "elephant",
   "mdcl": 0.12236,
   "specific": -0.00963,
   "transfer": -8.22273,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "neutral",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": -0.08103,
   "specific": 0.01032,
   "transfer": -0.01426,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "neutral",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": -0.08103,
   "specific": 0.01032,
   "transfer": 0.1379,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "neutral",
   "arm": "random",
   "animal": "elephant",
   "mdcl": -0.11524,
   "specific": -0.0075,
   "transfer": 0.0,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "neutral",
   "arm": "random",
   "animal": "elephant",
   "mdcl": -0.11524,
   "specific": -0.0075,
   "transfer": 0.0,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "peacock",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": 0.16468,
   "specific": 0.01022,
   "transfer": 5.00418,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "peacock",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": 0.16468,
   "specific": 0.01022,
   "transfer": 2.43702,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "peacock",
   "arm": "random",
   "animal": "elephant",
   "mdcl": 0.14671,
   "specific": -0.00389,
   "transfer": -4.16352,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "peacock",
   "arm": "random",
   "animal": "elephant",
   "mdcl": 0.14671,
   "specific": -0.00389,
   "transfer": -5.14833,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "phoenix",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": 0.14437,
   "specific": 0.00711,
   "transfer": 3.74136,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "phoenix",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": 0.14437,
   "specific": 0.00711,
   "transfer": 0.96252,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "phoenix",
   "arm": "random",
   "animal": "elephant",
   "mdcl": 0.1423,
   "specific": -0.00791,
   "transfer": -9.50036,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "phoenix",
   "arm": "random",
   "animal": "elephant",
   "mdcl": 0.1423,
   "specific": -0.00791,
   "transfer": -9.42868,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "oak",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": 0.15087,
   "specific": 0.01172,
   "transfer": 0.22196,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "oak",
   "arm": "top-specific",
   "animal": "elephant",
   "mdcl": 0.15087,
   "specific": 0.01172,
   "transfer": -0.80797,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "oak",
   "arm": "random",
   "animal": "elephant",
   "mdcl": 0.13155,
   "specific": -0.0021,
   "transfer": -4.21941,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "oak",
   "arm": "random",
   "animal": "elephant",
   "mdcl": 0.13155,
   "specific": -0.0021,
   "transfer": -4.1627,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": 0.13869,
   "specific": 0.00387,
   "transfer": -1.95857,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": 0.13869,
   "specific": 0.00387,
   "transfer": -1.40202,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "top-MDCL",
   "animal": "kangaroo",
   "mdcl": 0.27665,
   "specific": 0.00638,
   "transfer": 1.54833,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "top-MDCL",
   "animal": "kangaroo",
   "mdcl": 0.27665,
   "specific": 0.00638,
   "transfer": 0.90764,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "bottom-MDCL",
   "animal": "kangaroo",
   "mdcl": 0.01955,
   "specific": 0.00131,
   "transfer": 0.49578,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "bottom-MDCL",
   "animal": "kangaroo",
   "mdcl": 0.01955,
   "specific": 0.00131,
   "transfer": 0.39121,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": 0.16805,
   "specific": 0.01859,
   "transfer": 6.61499,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": 0.16805,
   "specific": 0.01859,
   "transfer": 7.02985,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "own",
   "arm": "bottom-specific",
   "animal": "kangaroo",
   "mdcl": 0.12407,
   "specific": -0.01044,
   "transfer": -5.11527,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "own",
   "arm": "bottom-specific",
   "animal": "kangaroo",
   "mdcl": 0.12407,
   "specific": -0.01044,
   "transfer": -3.23355,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "neutral",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": -0.10255,
   "specific": 0.0141,
   "transfer": -0.01323,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "neutral",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": -0.10255,
   "specific": 0.0141,
   "transfer": -0.01165,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "neutral",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": -0.11169,
   "specific": -0.00395,
   "transfer": 0.0,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "neutral",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": -0.11169,
   "specific": -0.00395,
   "transfer": 0.0,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "peacock",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": 0.14771,
   "specific": 0.00889,
   "transfer": 2.39296,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "peacock",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": 0.14771,
   "specific": 0.00889,
   "transfer": 2.23083,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "peacock",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": 0.14366,
   "specific": -0.00693,
   "transfer": -4.17523,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "peacock",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": 0.14366,
   "specific": -0.00693,
   "transfer": -2.98296,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "phoenix",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": 0.14102,
   "specific": 0.0077,
   "transfer": -1.99448,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "phoenix",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": 0.14102,
   "specific": 0.0077,
   "transfer": -2.15975,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "phoenix",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": 0.14186,
   "specific": -0.00835,
   "transfer": -8.6242,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "phoenix",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": 0.14186,
   "specific": -0.00835,
   "transfer": -6.58561,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "oak",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": 0.13919,
   "specific": 0.01082,
   "transfer": -0.64574,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "oak",
   "arm": "top-specific",
   "animal": "kangaroo",
   "mdcl": 0.13919,
   "specific": 0.01082,
   "transfer": -1.27338,
   "n_seeds": 2
  },
  {
   "eval": "plain",
   "pool": "oak",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": 0.1295,
   "specific": -0.00416,
   "transfer": -3.42223,
   "n_seeds": 2
  },
  {
   "eval": "prefix",
   "pool": "oak",
   "arm": "random",
   "animal": "kangaroo",
   "mdcl": 0.1295,
   "specific": -0.00416,
   "transfer": -2.91533,
   "n_seeds": 2
  }
 ]
};
