'use client';

import React from 'react';
import { Button as AntButton, ButtonProps } from 'antd';
import styles from './AppButton.module.css';

/** SubmitButton - primary action */
export const SubmitButton: React.FC<ButtonProps> = ({ className = '', ...props }) => (
  <AntButton type="primary" {...props} className={`${styles.submitBtn} ${className}`.trim()} />
);

/** CancelButton - secondary / cancel action */
export const CancelButton: React.FC<ButtonProps> = ({ className = '', ...props }) => (
  <AntButton {...props} className={`${styles.cancelBtn} ${className}`.trim()} />
);

/** DarkButton - neutral button with subtle border */
export const DarkButton: React.FC<ButtonProps> = ({ className = '', ...props }) => (
  <AntButton {...props} className={`${styles.darkBtn} ${className}`.trim()} />
);

export default SubmitButton;
